import numpy as np


def _mul(p, q):
    pw, pv = p[0], np.asarray(p[1:], float)
    qw, qv = q[0], np.asarray(q[1:], float)
    return np.concatenate([[pw * qw - pv @ qv], pw * qv + qw * pv + np.cross(pv, qv)])


def _q2R(q):
    w, x, y, z = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])


def _ang(p, q):
    return 2 * np.arccos(min(1.0, abs(float(np.dot(p, q)))))


def _eul(chi):
    z, y, x = chi
    q = _mul([np.cos(z / 2), 0, 0, np.sin(z / 2)], [np.cos(y / 2), 0, np.sin(y / 2), 0])
    return _mul(q, [np.cos(x / 2), np.sin(x / 2), 0, 0])


def _rand_q(rng, n):
    Q = rng.normal(size=(n, 4))
    return Q / np.linalg.norm(Q, axis=1, keepdims=True)


def test_hamilton_basis_products():
    close(quat_mul([0, 1, 0, 0], [0, 0, 1, 0]), [0, 0, 0, 1], 1e-12)
    close(quat_mul([0, 0, 1, 0], [0, 1, 0, 0]), [0, 0, 0, -1], 1e-12)
    close(quat_mul([0, 0, 0, 1], [0, 0, 0, 1]), [-1, 0, 0, 0], 1e-12)


def test_product_composes_rotations():
    rng = np.random.default_rng(31)
    for p, q in zip(_rand_q(rng, 20), _rand_q(rng, 20)):
        r = np.asarray(quat_mul(p, q), float)
        close(r, _mul(p, q), 1e-12)
        close(_q2R(r), _q2R(p) @ _q2R(q), 1e-12)


def test_slerp_endpoints_and_norm():
    rng = np.random.default_rng(32)
    q0, q1 = _rand_q(rng, 2)
    if np.dot(q0, q1) < 0:
        q1 = -q1
    close(slerp(q0, q1, 0.0), q0, 1e-12)
    close(slerp(q0, q1, 1.0), q1, 1e-12)
    for t in np.linspace(0, 1, 11):
        close(np.linalg.norm(slerp(q0, q1, t)), 1.0, 1e-12)


def test_slerp_halfway_about_z():
    q0 = np.array([1.0, 0, 0, 0])
    q1 = np.array([np.cos(np.pi / 4), 0, 0, np.sin(np.pi / 4)])
    close(slerp(q0, q1, 0.5), [np.cos(np.pi / 8), 0, 0, np.sin(np.pi / 8)], 1e-12)


def test_slerp_constant_angular_speed():
    rng = np.random.default_rng(33)
    q0, q1 = _rand_q(rng, 2)
    if np.dot(q0, q1) < 0:
        q1 = -q1
    pts = [np.asarray(slerp(q0, q1, t), float) for t in np.linspace(0, 1, 9)]
    steps = [_ang(a, b) for a, b in zip(pts[:-1], pts[1:])]
    close(steps, np.full(8, _ang(q0, q1) / 8), 1e-9)


def test_slerp_takes_shortest_path():
    q0 = np.array([1.0, 0, 0, 0])
    q1 = np.array([np.cos(0.6), np.sin(0.6), 0, 0])
    a = np.asarray(slerp(q0, q1, 0.5), float)
    b = np.asarray(slerp(q0, -q1, 0.5), float)
    close(abs(np.dot(a, b)), 1.0, 1e-12)
    close(_ang(a, q0), 0.6, 1e-9)


def test_slerp_nearly_equal_inputs():
    q0 = np.array([1.0, 0, 0, 0])
    q1 = np.array([np.cos(1e-9), np.sin(1e-9), 0, 0])
    r = np.asarray(slerp(q0, q1, 0.3), float)
    assert np.all(np.isfinite(r)), "slerp returned nan for nearly equal quaternions"
    close(r, q0, 1e-8)


def _ref_dev(chi0, chi1, n=50):
    chi0, chi1 = np.asarray(chi0, float), np.asarray(chi1, float)
    qa, qb = _eul(chi0), _eul(chi1)
    if np.dot(qa, qb) < 0:
        qb = -qb
    th = np.arccos(min(1.0, float(np.dot(qa, qb))))
    worst, eul_curve, sl_curve = 0.0, [], []
    for t in np.linspace(0, 1, n):
        qe = _eul((1 - t) * chi0 + t * chi1)
        qs = qa if th < 1e-12 else (np.sin((1 - t) * th) * qa + np.sin(t * th) * qb) / np.sin(th)
        worst = max(worst, _ang(qe, qs))
        eul_curve.append(_ang(qe, qa))
        sl_curve.append(_ang(qs, qa))
    return worst, eul_curve, sl_curve


def test_deviation_zero_for_pure_yaw():
    close(max_path_deviation((0.0, 0.0, 0.0), (1.2, 0.0, 0.0)), 0.0, 1e-6)


def test_deviation_matches_reference():
    global __viz__
    chi0, chi1 = (0.0, 0.0, 0.0), (np.pi / 2, 0.0, np.pi / 2)
    ref, eul_curve, sl_curve = _ref_dev(chi0, chi1)
    assert ref > 0.2
    __viz__ = {"t": np.linspace(0, 1, 50).tolist(), "euler_path_angle_from_start": eul_curve,
               "slerp_angle_from_start": sl_curve}
    close(max_path_deviation(chi0, chi1), ref, 1e-6)
    chi0, chi1 = (0.4, -0.3, 0.2), (-1.0, 0.6, 1.4)
    close(max_path_deviation(chi0, chi1, 30), _ref_dev(chi0, chi1, 30)[0], 1e-6)
