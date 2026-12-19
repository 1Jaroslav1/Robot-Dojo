import numpy as np

J0 = np.diag([0.01, 0.012, 0.02])


def _qmul(a, b):
    w1, x1, y1, z1 = a; w2, x2, y2, z2 = b
    return np.array([w1*w2 - x1*x2 - y1*y2 - z1*z2, w1*x2 + x1*w2 + y1*z2 - z1*y2,
                     w1*y2 - x1*z2 + y1*w2 + z1*x2, w1*z2 + x1*y2 - y1*x2 + z1*w2])


def _q_from_rpy(r, p, y):
    cr, sr, cp, sp, cy, sy = np.cos(r/2), np.sin(r/2), np.cos(p/2), np.sin(p/2), np.cos(y/2), np.sin(y/2)
    return np.array([cr*cp*cy + sr*sp*sy, sr*cp*cy - cr*sp*sy, cr*sp*cy + sr*cp*sy, cr*cp*sy - sr*sp*cy])


def _rpy(q):
    w, x, y, z = q
    return np.array([np.arctan2(2*(w*x + y*z), 1 - 2*(x*x + y*y)),
                     np.arcsin(np.clip(2*(w*y - z*x), -1, 1)),
                     np.arctan2(2*(w*z + x*y), 1 - 2*(y*y + z*z))])


def test_exact_value():
    w = np.array([0.5, -0.3, 1.0])
    tau = attitude_torque([0.1, 0.0, -0.2], w, [0.0, 0.1, 0.0], J0, [6, 6, 3], [25, 25, 10])
    e = np.array([-0.1, 0.1, 0.2]); wd = np.array([6, 6, 3]) * e
    close(tau, J0 @ (np.array([25, 25, 10]) * (wd - w)) + np.cross(w, J0 @ w), 1e-12)


def test_yaw_wrap():
    tau = attitude_torque([0, 0, 0], [0, 0, 0], [0, 0, np.deg2rad(350)], J0, [1, 1, 1], [1, 1, 1])
    close(tau, [0, 0, 0.02 * np.deg2rad(-10)], 1e-12)


def test_step_response_3d():
    q = _q_from_rpy(0.3, -0.2, 0.5); w = np.zeros(3); dt = 0.002
    e0 = np.array([0.3, -0.2, 0.5]); hist = []
    for i in range(int(1.5 / dt)):
        tau = np.asarray(attitude_torque(_rpy(q), w, [0, 0, 0], J0, [6, 6, 6], [25, 25, 25]), float)
        w = w + dt * np.linalg.solve(J0, tau - np.cross(w, J0 @ w))
        q = q + dt * 0.5 * _qmul(q, np.r_[0.0, w]); q /= np.linalg.norm(q)
        hist.append(_rpy(q))
    hist = np.array(hist)
    globals()["__viz__"] = {"t": (np.arange(len(hist))[::10] * dt).tolist(), "roll": hist[::10, 0].tolist(),
                            "pitch": hist[::10, 1].tolist(), "yaw": hist[::10, 2].tolist()}
    assert np.max(np.abs(hist[-1])) < np.deg2rad(1.0), f"not settled: {np.rad2deg(hist[-1])} deg"
    over = np.max(-hist * np.sign(e0), axis=0)
    assert np.all(over < 0.1 * np.abs(e0)), f"overshoot {over} rad"
