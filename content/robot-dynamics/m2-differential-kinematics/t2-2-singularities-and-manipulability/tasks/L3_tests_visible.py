import numpy as np


def test_sigma_min_matches_svd():
    J = ur5_jacobian(np.array([0.1, -1.0, 1.2, -0.5, 1.0, 0.3]))
    assert abs(sigma_min(J) - np.linalg.svd(J, compute_uv=False)[-1]) < 1e-12
