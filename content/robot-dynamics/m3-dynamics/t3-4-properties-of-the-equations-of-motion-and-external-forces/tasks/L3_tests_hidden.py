import numpy as np


def _r34l3_cases():
    rng = np.random.default_rng(161)
    out = [np.array([[-0.5, -0.2], [1.1, 0.6]]), np.array([[0.0, 0.0, -0.3], [2.0, 1.0, 0.4]])]
    out += [rng.normal(size=(2, 2)) for _ in range(3)] + [rng.normal(size=(2, 3)) for _ in range(2)]
    return out


def _r34l3_check_axes(A, U):
    A = np.asarray(A, float)
    assert A.shape == U.shape, f"axes shape {A.shape}"
    close(np.abs(np.sum(A * U, axis=0)), np.ones(U.shape[1]), 1e-9)


def test_velocity_ellipsoid():
    for J in _r34l3_cases():
        U, s, _ = np.linalg.svd(J)
        r, A = velocity_ellipsoid(J)
        close(r, s, 1e-10)
        _r34l3_check_axes(A, U)


def test_force_ellipsoid():
    for J in _r34l3_cases():
        U, s, _ = np.linalg.svd(J)
        r, A = force_ellipsoid(J)
        close(r, 1 / s[::-1], 1e-10)
        _r34l3_check_axes(A, U[:, ::-1])


def test_duality_and_boundary():
    for J in _r34l3_cases():
        rv, Av = velocity_ellipsoid(J); rf, Af = force_ellipsoid(J)
        close(np.asarray(rv) * np.asarray(rf)[::-1], np.ones(2), 1e-10)
        for k in range(2):
            F = rf[k] * np.asarray(Af, float)[:, k]
            close(F @ J @ J.T @ F, 1.0, 1e-9)   # tip of each force axis lies on the boundary
