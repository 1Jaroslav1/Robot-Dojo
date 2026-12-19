import numpy as np

_UR5 = [(0.089159, 0, np.pi / 2), (0, -0.425, 0), (0, -0.39225, 0), (0.10915, 0, np.pi / 2), (0.09465, 0, -np.pi / 2), (0.0823, 0, 0)]


def _t_frames(q):
    T = np.eye(4)
    F = [T]
    for i, (d, a, al) in enumerate(_UR5):
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(al), np.sin(al)
        T = T @ np.array([[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1.0]])
        F.append(T)
    return F


def _t_jac(q):
    F = _t_frames(q)
    J = np.zeros((6, 6))
    for i in range(6):
        z = F[i][:3, 2]
        J[:3, i] = np.cross(z, F[-1][:3, 3] - F[i][:3, 3])
        J[3:, i] = z
    return J


def _t_zyx(C):
    return np.array([np.arctan2(C[1, 0], C[0, 0]), np.arctan2(-C[2, 0], np.hypot(C[2, 1], C[2, 2])), np.arctan2(C[2, 1], C[2, 2])])


def _t_R(chi):
    z, y, x = chi
    Rz = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    Rx = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    return Rz @ Ry @ Rx


def _t_wrap(a):
    return (a + np.pi) % (2 * np.pi) - np.pi


def test_E_maps_euler_rates_to_omega():
    rng = np.random.default_rng(11)
    h = 1e-6
    for _ in range(10):
        chi = rng.uniform(-1.2, 1.2, 3)
        chid = rng.normal(size=3)
        W = (_t_R(chi + h * chid) - _t_R(chi - h * chid)) / (2 * h) @ _t_R(chi).T
        close(np.asarray(E_zyx(chi)) @ chid, [W[2, 1], W[0, 2], W[1, 0]], 1e-7)


def test_analytic_jacobian_matches_fd_of_euler_angles():
    rng = np.random.default_rng(12)
    h = 1e-6
    done = 0
    while done < 6:
        q = rng.uniform(-np.pi, np.pi, 6)
        T = _t_frames(q)[-1]
        chi = _t_zyx(T[:3, :3])
        if abs(np.cos(chi[1])) < 0.2 or abs(abs(chi[0]) - np.pi) < 0.1 or abs(abs(chi[2]) - np.pi) < 0.1:
            continue
        JA = np.asarray(analytic_jacobian_zyx(_t_jac(q), chi))
        assert JA.shape == (6, 6)
        Jfd = np.zeros((6, 6))
        for i in range(6):
            e = np.zeros(6)
            e[i] = h
            Tp, Tm = _t_frames(q + e)[-1], _t_frames(q - e)[-1]
            Jfd[:3, i] = (Tp[:3, 3] - Tm[:3, 3]) / (2 * h)
            Jfd[3:, i] = _t_wrap(_t_zyx(Tp[:3, :3]) - _t_zyx(Tm[:3, :3])) / (2 * h)
        close(JA, Jfd, 1e-5)
        done += 1


def test_raises_at_singularity():
    J = _t_jac(np.array([0.1, -1.0, 1.2, -0.5, 1.0, 0.3]))
    try:
        analytic_jacobian_zyx(J, [0.4, np.pi / 2, 0.1])
    except ValueError:
        return
    raise AssertionError("analytic_jacobian_zyx must raise ValueError at pitch = 90 deg")


def test_det_E_vanishes_only_at_pitch_90():
    for y in [-1.4, -0.5, 0.0, 0.7, 1.3]:
        assert not zyx_is_singular([0.2, y, 0.3])
        assert abs(abs(np.linalg.det(E_zyx([0.2, y, 0.3]))) - abs(np.cos(y))) < 1e-9
    assert zyx_is_singular([1.0, -np.pi / 2, 2.0])


def test_singular_pitches_listed():
    got = sorted(float(v) for v in SINGULAR_PITCHES)
    close(got, [-np.pi / 2, np.pi / 2], 1e-6)
