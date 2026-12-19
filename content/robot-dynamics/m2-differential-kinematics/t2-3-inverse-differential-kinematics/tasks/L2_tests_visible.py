import numpy as np


def test_dls_with_zero_damping_is_inverse():
    J = np.array([[-1.0, -1.0], [1.0, 0.0]])
    close(dls_solve(J, [0.1, 0.0], 0.0), [0.0, -0.1], 1e-12)
