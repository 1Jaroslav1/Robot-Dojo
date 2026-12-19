import numpy as np

_UR5 = [[0, 0.089159, 0, np.pi / 2], [0, 0, -0.425, 0], [0, 0, -0.39225, 0],
        [0, 0.10915, 0, np.pi / 2], [0, 0.09465, 0, -np.pi / 2], [0, 0.0823, 0, 0]]


def _t_dh(t, d, a, al):
    ct, st, ca, sa = np.cos(t), np.sin(t), np.cos(al), np.sin(al)
    return np.array([[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1.0]])


def _t_fk(dh, q, types=None):
    types = types or "R" * len(dh)
    T = np.eye(4)
    for i, (t0, d, a, al) in enumerate(dh):
        T = T @ (_t_dh(t0 + q[i], d, a, al) if types[i] == "R" else _t_dh(t0, d + q[i], a, al))
    return T


def _t_fdj(dh, q, types=None, h=1e-6):
    n = len(q)
    R0 = _t_fk(dh, q, types)[:3, :3]
    J = np.zeros((6, n))
    for i in range(n):
        e = np.zeros(n)
        e[i] = h
        Tp, Tm = _t_fk(dh, q + e, types), _t_fk(dh, q - e, types)
        J[:3, i] = (Tp[:3, 3] - Tm[:3, 3]) / (2 * h)
        W = (Tp[:3, :3] - Tm[:3, :3]) / (2 * h) @ R0.T
        J[3:, i] = [W[2, 1], W[0, 2], W[1, 0]]
    return J


def test_fk_matches_reference_ur5():
    rng = np.random.default_rng(3)
    for _ in range(5):
        q = rng.uniform(-np.pi, np.pi, 6)
        close(fk_dh(_UR5, q), _t_fk(_UR5, q), 1e-9)


def test_ur5_jacobian_matches_finite_differences():
    rng = np.random.default_rng(4)
    for _ in range(8):
        q = rng.uniform(-np.pi, np.pi, 6)
        close(geometric_jacobian(_UR5, q), _t_fdj(_UR5, q), 1e-6)


def test_mixed_chain_with_prismatic_joints():
    rng = np.random.default_rng(5)
    types = "RRPRP"
    for _ in range(6):
        dh = np.column_stack([rng.uniform(-1, 1, 5), rng.uniform(-0.3, 0.3, 5), rng.uniform(-0.5, 0.5, 5), rng.uniform(-np.pi, np.pi, 5)])
        q = rng.uniform(-1.5, 1.5, 5)
        close(fk_dh(dh, q, types), _t_fk(dh, q, types), 1e-9)
        J = np.asarray(geometric_jacobian(dh, q, types))
        close(J, _t_fdj(dh, q, types), 1e-6)
        close(J[3:, 2], np.zeros(3), 1e-12)


def test_your_fd_jacobian():
    rng = np.random.default_rng(6)
    q = rng.uniform(-np.pi, np.pi, 6)
    close(fd_jacobian(_UR5, q), _t_fdj(_UR5, q), 1e-6)
    dh = [[0.2, 0.1, 0.3, 0.5], [0.0, 0.2, 0.0, -1.0], [0.1, 0.0, 0.4, 0.3]]
    close(fd_jacobian(dh, [0.3, 0.2, -0.4], "RPR"), _t_fdj(dh, np.array([0.3, 0.2, -0.4]), "RPR"), 1e-6)


def test_planar_2r_reference_value():
    J = np.asarray(geometric_jacobian([[0, 0, 1.0, 0], [0, 0, 1.0, 0]], [0.0, np.pi / 2]))
    close(J[:2, :], [[-1, -1], [1, 0]], 1e-9)
