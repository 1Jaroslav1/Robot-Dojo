import numpy as np


def test_square_stance_shares_weight():
    P = np.array([[0.3, 0.2, 0], [0.3, -0.2, 0], [-0.3, 0.2, 0], [-0.3, -0.2, 0]])
    f = np.asarray(contact_forces(P, np.array([0, 0, 400.0, 0, 0, 0]), 0.6), float)
    assert f.shape == (4, 3), f"expected (4, 3), got {f.shape}"
    close(f[:, 2], [100, 100, 100, 100], 1e-4)
