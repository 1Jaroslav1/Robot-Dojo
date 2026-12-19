import numpy as np


def _rot(axis, ang):
    a = np.asarray(axis, float); a = a / np.linalg.norm(a)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K


def _angle(R):
    return np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))


def test_hat_vee():
    w = np.array([0.3, -1.2, 2.0])
    close(np.asarray(hat(w)) @ np.array([1.0, 2, 3]), np.cross(w, [1.0, 2, 3]), 1e-12)
    close(vee(hat(w)), w, 1e-12)


def test_error_values():
    close(attitude_error(np.eye(3), np.eye(3)), np.zeros(3), 1e-12)
    close(attitude_error(_rot([1, 0, 0], 0.3), np.eye(3)), [np.sin(0.3), 0, 0], 1e-12)
    Rd = _rot([0, 0, 1], 1.0)
    close(attitude_error(Rd @ _rot([0, 1, 0], -0.4), Rd), [0, -np.sin(0.4), 0], 1e-12)


def test_torque_includes_gyroscopic_term():
    J = np.diag([0.01, 0.012, 0.02]); w = np.array([1.0, -2.0, 0.5])
    tau = so3_control(np.eye(3), w, np.eye(3), J, 1.0, 0.2)
    close(tau, -0.2 * w + np.cross(w, J @ w), 1e-12)


def test_desired_rotation():
    R, T = desired_rotation([0, 0, 0], 0.0)
    close(R, np.eye(3), 1e-12); close(T, 9.81, 1e-12)
    R, T = desired_rotation([9.81, 0, 0], 0.0)
    close(R, _rot([0, 1, 0], np.pi / 4), 1e-9); close(T, 9.81 * np.sqrt(2), 1e-9)
    R, T = desired_rotation([1.0, -2.0, 3.0], 0.7)
    R = np.asarray(R)
    close(R.T @ R, np.eye(3), 1e-9)
    close(R[:, 2] * T, [1.0, -2.0, 12.81], 1e-9)
    # b1 lies in the plane spanned by b1c and b3
    b1c = np.array([np.cos(0.7), np.sin(0.7), 0])
    close(np.linalg.det(np.column_stack([R[:, 0], R[:, 2], b1c])), 0.0, 1e-9)
    assert R[:, 0] @ b1c > 0


def _flip(R0, J, kR, kW, T=2.0, dt=0.002):
    R = R0.copy(); w = np.zeros(3); ang = []
    for _ in range(int(T / dt)):
        tau = np.asarray(so3_control(R, w, np.eye(3), J, kR, kW), float)
        w = w + dt * np.linalg.solve(J, tau - np.cross(w, J @ w))
        R = R @ _rot(w, np.linalg.norm(w) * dt) if np.linalg.norm(w) > 0 else R
        ang.append(_angle(R))
    return np.array(ang)


def test_recovers_from_large_flips():
    J = np.diag([0.01, 0.01, 0.02])
    out = {}
    for name, axis, a in [("roll170", [1, 0, 0], np.deg2rad(170)), ("diag175", [1, 1, 0.3], np.deg2rad(175)),
                          ("pitch120", [0, 1, 0], np.deg2rad(120))]:
        ang = _flip(_rot(axis, a), J, kR=1.0, kW=0.2)
        out[name] = np.rad2deg(ang[::10]).tolist()
        assert np.rad2deg(ang[-1]) < 2.0, f"{name}: still {np.rad2deg(ang[-1]):.1f} deg off after 2 s"
    globals()["__viz__"] = {"t": (np.arange(len(out["roll170"])) * 0.02).tolist(), **out}
