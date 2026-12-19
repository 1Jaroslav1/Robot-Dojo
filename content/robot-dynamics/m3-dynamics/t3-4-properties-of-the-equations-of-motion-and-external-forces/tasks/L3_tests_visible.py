import numpy as np


def test_diagonal_jacobian():
    r, A = velocity_ellipsoid(np.diag([2.0, 0.5]))
    close(r, [2.0, 0.5], 1e-12)
    r, A = force_ellipsoid(np.diag([2.0, 0.5]))
    close(r, [2.0, 0.5], 1e-12)
    close(np.abs(A), [[0.0, 1.0], [1.0, 0.0]], 1e-12)
