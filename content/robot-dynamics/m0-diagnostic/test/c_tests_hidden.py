import numpy as np


def _rot(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q * np.sign(np.diag(R))
    return Q if np.linalg.det(Q) > 0 else -Q


def _Rx(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def _point_cloud_inertia(ms, rs, about):
    d = rs - about
    return np.einsum("i,ijk->jk", ms, np.einsum("ij,ij->i", d, d)[:, None, None] * np.eye(3) - np.einsum("ij,ik->ijk", d, d))


def _link():
    """Graded link: aluminium box body tilted 30 deg about x, two motor cylinders, a payload point mass."""
    return [
        {"m": 2.0, "I": box_inertia(2.0, 0.40, 0.08, 0.06), "C": _Rx(np.pi / 6), "p": [0.20, 0.0, 0.0]},
        {"m": 0.8, "I": cylinder_inertia(0.8, 0.04, 0.10), "C": np.eye(3), "p": [0.0, 0.0, 0.05]},
        {"m": 0.5, "I": cylinder_inertia(0.5, 0.03, 0.08), "C": np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float), "p": [0.40, 0.0, 0.04]},
        {"m": 0.3, "I": np.zeros((3, 3)), "C": np.eye(3), "p": [0.45, 0.02, -0.03]},
    ]


def test_primitives():
    close(box_inertia(6.0, 1.0, 1.0, 1.0), np.eye(3), 1e-12)
    close(box_inertia(12.0, 1.0, 2.0, 3.0), np.diag([13.0, 10.0, 5.0]), 1e-12)
    close(cylinder_inertia(2.0, 0.5, 1.0), np.diag([(3 * 0.25 + 1) / 6, (3 * 0.25 + 1) / 6, 0.25]), 1e-12)


def test_graded_link_against_independent_reference():
    parts = _link()
    m, com, I = composite(parts)
    ms = np.array([p["m"] for p in parts]); ps = np.array([p["p"] for p in parts], float)
    com_ref = ms @ ps / ms.sum()
    I_ref = np.zeros((3, 3))
    for p in parts:
        Ib = p["C"] @ p["I"] @ p["C"].T
        d = np.asarray(p["p"], float) - com_ref
        I_ref += Ib + p["m"] * (np.dot(d, d) * np.eye(3) - np.outer(d, d))
    close(m, 3.6, 1e-12)
    close(com, com_ref, 1e-12)
    close(I, I_ref, 1e-12)
    close(I, np.asarray(I).T, 1e-15)


def test_point_cloud_matches_direct_sum():
    rng = np.random.default_rng(1021)
    ms, rs = rng.uniform(0.1, 1.0, 200), rng.normal(size=(200, 3))
    parts = [{"m": mi, "I": np.zeros((3, 3)), "C": np.eye(3), "p": ri} for mi, ri in zip(ms, rs)]
    m, com, I = composite(parts)
    close(com, ms @ rs / ms.sum(), 1e-12)
    close(I, _point_cloud_inertia(ms, rs, ms @ rs / ms.sum()), 1e-10)


def test_rotating_the_whole_body():
    rng = np.random.default_rng(1022)
    R = _rot(rng)
    parts = _link()
    m, com, I = composite(parts)
    turned = [{"m": p["m"], "I": p["I"], "C": R @ p["C"], "p": R @ np.asarray(p["p"], float)} for p in parts]
    m2, com2, I2 = composite(turned)
    close(com2, R @ com, 1e-12)
    close(I2, R @ I @ R.T, 1e-12)


def test_principal_axes():
    m, com, I = composite(_link())
    w, V = principal(I)
    w, V = np.asarray(w, float), np.asarray(V, float)
    assert np.all(np.diff(w) >= 0), "moments in ascending order"
    assert w[0] > 0, "a real body has a positive-definite inertia"
    assert w[0] + w[1] >= w[2] - 1e-12, "triangle inequality of principal moments"
    close(V.T @ V, np.eye(3), 1e-12)
    close(np.linalg.det(V), 1.0, 1e-12)
    close(V @ np.diag(w) @ V.T, I, 1e-12)


def test_parallel_axis_round_trip():
    m, com, I = composite(_link())
    rng = np.random.default_rng(1023)
    pnt = rng.normal(size=3)
    Ip = np.asarray(inertia_about(I, m, com, pnt), float)
    # moving back to the CoM recovers I: I_com = I_p - m(...) with the same offset
    d = pnt - com
    close(Ip - m * (d @ d * np.eye(3) - np.outer(d, d)), I, 1e-12)
    assert np.trace(Ip) > np.trace(I), "inertia about the centre of mass is the smallest"


def test_kinetic_energy_matches_point_cloud():
    rng = np.random.default_rng(1024)
    ms, rs = rng.uniform(0.1, 1.0, 100), rng.normal(size=(100, 3))
    m, com = ms.sum(), ms @ rs / ms.sum()
    I = _point_cloud_inertia(ms, rs, com)
    v, w = rng.normal(size=3), rng.normal(size=3)
    vel = v + np.cross(w, rs - com)              # rigid-body velocity of every point
    T_ref = 0.5 * np.sum(ms * np.einsum("ij,ij->i", vel, vel))
    close(kinetic_energy(m, I, v, w), T_ref, 1e-10)
