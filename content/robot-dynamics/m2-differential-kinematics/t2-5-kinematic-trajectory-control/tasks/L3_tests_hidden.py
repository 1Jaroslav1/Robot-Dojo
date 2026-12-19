import numpy as np

_UR5T = [(0.089159, 0, np.pi / 2), (0, -0.425, 0), (0, -0.39225, 0), (0.10915, 0, np.pi / 2), (0.09465, 0, -np.pi / 2), (0.0823, 0, 0)]


def _t_fkj(q):
    T = np.eye(4)
    z, p = [], []
    for i, (d, a, al) in enumerate(_UR5T):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(al), np.sin(al)
        T = T @ np.array([[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1.0]])
    J = np.zeros((6, 6))
    for i in range(6):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def _t_Rz(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def _t_angle(R):
    return float(np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)))


_Q0 = np.array([0.3, -1.2, 1.4, -1.8, -1.57, 0.2])
_T0, _ = _t_fkj(_Q0)
_W = 2 * np.pi / 2.0


def _t_ref(t):
    p = _T0[:3, 3] + 0.08 * np.array([np.cos(_W * t) - 1, np.sin(_W * t), 0.0])
    v = 0.08 * _W * np.array([-np.sin(_W * t), np.cos(_W * t), 0.0])
    R = _t_Rz(0.3 * np.sin(_W * t)) @ _T0[:3, :3]
    w = np.array([0.0, 0.0, 0.3 * _W * np.cos(_W * t)])
    return p, R, v, w


_CACHE = {}


def _t_run(dt=0.002, T_end=2.0):
    if "r" in _CACHE:
        return _CACHE["r"]
    q = _Q0.copy()
    ep, eo = [], []
    for k in range(int(round(T_end / dt))):
        p, R, v, w = _t_ref(k * dt)
        T, _ = _t_fkj(q)
        ep.append(float(np.linalg.norm(p - T[:3, 3])))
        eo.append(_t_angle(R @ T[:3, :3].T))
        q = q + dt * np.asarray(pose_step(q, p, R, v, w, 20.0, 20.0), float)
    _CACHE["r"] = (ep, eo)
    return ep, eo


def test_rotation_error():
    R = _t_Rz(0.4) @ _T0[:3, :3]
    close(rotation_error(_t_Rz(0.7) @ _T0[:3, :3], R), [0, 0, 0.3], 1e-9)
    close(rotation_error(R, R), np.zeros(3), 1e-12)


def test_step_realises_commanded_twist():
    q = np.array([0.1, -1.0, 1.3, -1.5, -1.4, 0.5])
    T, J = _t_fkj(q)
    p_d = T[:3, 3] + np.array([0.01, 0.0, -0.005])
    R_d = _t_Rz(0.02) @ T[:3, :3]
    v_d, w_d = np.array([0.05, 0.0, 0.0]), np.array([0.0, 0.1, 0.0])
    qd = np.asarray(pose_step(q, p_d, R_d, v_d, w_d, 10.0, 5.0))
    want = np.concatenate([v_d + 10.0 * (p_d - T[:3, 3]), w_d + 5.0 * np.array([0, 0, 0.02])])
    close(J @ qd, want, 1e-8)


def test_full_pose_tracking():
    ep, eo = _t_run()
    assert max(ep) < 1e-3, f"max position error {max(ep) * 1000:.3f} mm (must be < 1 mm)"
    assert np.degrees(max(eo)) < 0.1, f"max orientation error {np.degrees(max(eo)):.4f} deg (must be < 0.1 deg)"


try:
    _ep, _eo = _t_run()
    __viz__ = {"t": [round(0.002 * k, 4) for k in range(0, len(_ep), 5)],
               "position_error_mm": [1000 * v for v in _ep[::5]],
               "orientation_error_deg": [float(np.degrees(v)) for v in _eo[::5]]}
except Exception:
    __viz__ = {}
