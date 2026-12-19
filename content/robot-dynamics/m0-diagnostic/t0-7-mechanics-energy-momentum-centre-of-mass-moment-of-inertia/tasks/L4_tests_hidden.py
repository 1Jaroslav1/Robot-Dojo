import numpy as np


def _rot(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q * np.sign(np.diag(R))
    if np.linalg.det(Q) < 0:
        Q[:, 0] = -Q[:, 0]
    return Q


def _Rz(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def test_primitives():
    close(box_inertia(6.0, 1.0, 1.0, 1.0), np.eye(3), 1e-12)
    close(box_inertia(12.0, 1.0, 2.0, 3.0), np.diag([13.0, 10.0, 5.0]), 1e-12)
    close(cylinder_inertia(2.0, 0.5, 1.0), np.diag([(3 * 0.25 + 1) / 6, (3 * 0.25 + 1) / 6, 0.25]), 1e-12)


def test_box_rotated_by_C():
    # a 1 x 3 x 0.2 box turned 90 deg about z swaps its x and y moments
    I = np.asarray(rotate_inertia(box_inertia(2.0, 1.0, 3.0, 0.2), _Rz(np.pi / 2)), float)
    close(np.diag(I), [2 / 12 * (1 + 0.04), 2 / 12 * (9 + 0.04), 2 / 12 * 10], 1e-12)
    # 45 deg about z: products of inertia appear, trace and eigenvalues stay
    I0 = box_inertia(2.0, 1.0, 3.0, 0.2)
    I45 = np.asarray(rotate_inertia(I0, _Rz(np.pi / 4)), float)
    close(I45[0, 1], 0.5 * (I0[0, 0] - I0[1, 1]), 1e-12)
    close(np.linalg.eigvalsh(I45), np.sort(np.diag(I0)), 1e-12)


def test_parallel_axis_3d():
    rng = np.random.default_rng(731)
    for _ in range(5):
        d = rng.normal(size=3)
        I = np.asarray(parallel_axis_3d(np.zeros((3, 3)), 2.0, d), float)
        # a point mass: I = m (|d|^2 E - d d^T), so I d = 0 (no inertia about the line through it)
        close(I @ d, np.zeros(3), 1e-12)
        close(np.trace(I), 2 * 2.0 * d @ d, 1e-12)


def _parts(rng):
    box = {"m": rng.uniform(1, 4), "I": None, "C": _rot(rng), "p": rng.normal(size=3) * 0.2}
    a, b, c = rng.uniform(0.1, 0.6, size=3)
    box["I"] = box_inertia(box["m"], a, b, c)
    parts = [box]
    for _ in range(2):
        m, r, h = rng.uniform(0.3, 2), rng.uniform(0.02, 0.1), rng.uniform(0.1, 0.4)
        parts.append({"m": m, "I": cylinder_inertia(m, r, h), "C": _rot(rng), "p": rng.normal(size=3) * 0.3})
    return parts


def _reference(parts):
    # independent route: everything about the origin first, then shift back to the CoM
    M = sum(p["m"] for p in parts)
    c = sum(p["m"] * np.asarray(p["p"]) for p in parts) / M
    IO = np.zeros((3, 3))
    for p in parts:
        r = np.asarray(p["p"])
        IO += p["C"] @ p["I"] @ p["C"].T + p["m"] * (r @ r * np.eye(3) - np.outer(r, r))
    return M, c, IO - M * (c @ c * np.eye(3) - np.outer(c, c))


def test_composite_box_plus_two_cylinders():
    rng = np.random.default_rng(732)
    for _ in range(10):
        parts = _parts(rng)
        M, c, I = composite_inertia(parts)
        Mr, cr, Ir = _reference(parts)
        close(M, Mr, 1e-12)
        close(c, cr, 1e-12)
        I = np.asarray(I, float)
        close(I, Ir, 1e-10)
        close(I, I.T, 1e-12)
        lam = np.linalg.eigvalsh(I)
        assert lam[0] > 0, "inertia tensor must be positive definite"
        assert lam[0] + lam[1] >= lam[2] - 1e-12, "principal moments must satisfy the triangle inequality"


def test_rotating_every_part():
    rng = np.random.default_rng(733)
    parts = _parts(rng)
    R = _rot(rng)
    moved = [{"m": p["m"], "I": p["I"], "C": R @ p["C"], "p": R @ p["p"]} for p in parts]
    M, c, I = composite_inertia(parts)
    M2, c2, I2 = composite_inertia(moved)
    close(c2, R @ np.asarray(c), 1e-12)
    close(I2, R @ np.asarray(I) @ R.T, 1e-10)


def test_single_part_at_origin():
    I0 = box_inertia(3.0, 0.4, 0.2, 0.1)
    M, c, I = composite_inertia([{"m": 3.0, "I": I0, "C": np.eye(3), "p": np.array([1.0, 2.0, 3.0])}])
    close(c, [1, 2, 3], 1e-12)
    close(I, I0, 1e-12)


def test_monte_carlo_box():
    rng = np.random.default_rng(734)
    C, p = _rot(rng), np.array([0.3, -0.2, 0.1])
    dims = np.array([0.4, 0.2, 0.1])
    exact = parallel_axis_3d(rotate_inertia(box_inertia(2.0, *dims), C), 2.0, p)
    est = np.asarray(mc_inertia_box(2.0, dims, C, p, 200_000, np.random.default_rng(5)), float)
    rel = np.abs(est - np.asarray(exact)).max() / np.abs(np.asarray(exact)).max()
    assert rel < 0.02, f"Monte-Carlo estimate off by {rel:.1%} of the largest entry"
    again = np.asarray(mc_inertia_box(2.0, dims, C, p, 200_000, np.random.default_rng(5)), float)
    close(again, est, 0.0)
    close(est, est.T, 1e-12)
