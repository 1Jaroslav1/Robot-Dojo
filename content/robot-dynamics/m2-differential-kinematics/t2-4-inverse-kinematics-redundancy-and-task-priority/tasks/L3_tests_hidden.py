import numpy as np

_D = [0.34, 0.0, 0.4, 0.0, 0.4, 0.0, 0.126]
_AL = [-np.pi / 2, np.pi / 2, np.pi / 2, -np.pi / 2, -np.pi / 2, np.pi / 2, 0.0]
_QX = np.radians([170, 120, 170, 120, 170, 120, 175])
_QN = -_QX


def _t_fkj(q):
    T = np.eye(4)
    z, p = [], []
    for i in range(7):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(_AL[i]), np.sin(_AL[i])
        T = T @ np.array([[ct, -st * ca, st * sa, 0], [st, ct * ca, -ct * sa, 0], [0, sa, ca, _D[i]], [0, 0, 0, 1.0]])
    J = np.zeros((6, 7))
    for i in range(7):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def _t_rv(R):
    th = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    return 0.5 * v if th < 1e-9 else th / (2 * np.sin(th)) * v


def test_gradient_formula():
    rng = np.random.default_rng(131)
    qn, qx = -rng.uniform(1, 3, 7), rng.uniform(1, 3, 7)
    q = rng.uniform(qn, qx)
    close(joint_limit_gradient(q, qn, qx), (q - (qn + qx) / 2) / (qx - qn) ** 2, 1e-12)
    h = 1e-6
    H = lambda x: 0.5 * np.sum(((x - (qn + qx) / 2) / (qx - qn)) ** 2)
    fd = np.array([(H(q + h * e) - H(q - h * e)) / (2 * h) for e in np.eye(7)])
    close(joint_limit_gradient(q, qn, qx), fd, 1e-7)


def test_projector_properties():
    rng = np.random.default_rng(132)
    for m in [3, 6]:
        J = rng.normal(size=(m, 7))
        N = np.asarray(nullspace_projector(J))
        close(J @ N, np.zeros((m, 7)), 1e-10)
        close(N @ N, N, 1e-10)
        close(N, N.T, 1e-10)


def test_hand_is_not_disturbed():
    rng = np.random.default_rng(133)
    for _ in range(10):
        q = rng.uniform(_QN, _QX)
        _, J = _t_fkj(q)
        xd = rng.normal(size=6)
        qd = np.asarray(redundant_step(J, xd, q, _QN, _QX, k0=80.0))
        close(J @ qd, xd, 1e-9)


_Q0 = np.array([0.0, 0.6, 0.3, -1.3, 2.7, 1.0, 0.0])


def _t_hold(steps=300, dt=0.01, K=10.0):
    T0, _ = _t_fkj(_Q0)
    q = _Q0.copy()
    drift = 0.0
    margins = []
    for _ in range(steps):
        T, J = _t_fkj(q)
        e = np.concatenate([T0[:3, 3] - T[:3, 3], _t_rv(T0[:3, :3] @ T[:3, :3].T)])
        drift = max(drift, float(np.max(np.abs(e))))
        q = q + dt * np.asarray(redundant_step(J, K * e, q, _QN, _QX, k0=50.0), float)
        margins.append(float(_QX[4] - q[4]))
    T, _ = _t_fkj(q)
    e = np.concatenate([T0[:3, 3] - T[:3, 3], _t_rv(T0[:3, :3] @ T[:3, :3].T)])
    return q, max(drift, float(np.max(np.abs(e)))), margins


def test_moves_away_from_joint_limit_while_holding_pose():
    q, drift, margins = _t_hold()
    H = lambda x: 0.5 * np.sum(((x - (_QN + _QX) / 2) / (_QX - _QN)) ** 2)
    assert drift < 1e-3, f"hand moved by {drift:.2e} (must stay below 1 mm / 1 mrad)"
    gain = margins[-1] - (_QX[4] - _Q0[4])
    assert gain > 0.05, f"joint 5 gained only {gain:.3f} rad of margin to its limit"
    assert H(q) < H(_Q0) - 0.002, "the joint-limit cost must decrease"


try:
    _q, _d, _m = _t_hold()
    __viz__ = {"t": [0.01 * (k + 1) for k in range(len(_m))], "joint5_margin_rad": _m}
except Exception:
    __viz__ = {}
