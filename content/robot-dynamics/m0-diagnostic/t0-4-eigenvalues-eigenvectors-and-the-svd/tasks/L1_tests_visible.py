import numpy as np


def test_plan_matrix():
    lams, V = eig_sym2([[2.0, 1.0], [1.0, 2.0]])
    close(lams, [1.0, 3.0], 1e-12)
    close(abs(V[0, 1] / V[1, 1]), 1.0, 1e-12)    # lambda = 3 goes with (1, 1)


def test_rotation_has_complex_eigenvalues():
    close(np.abs(eigvals2([[0.0, -1.0], [1.0, 0.0]])), [1.0, 1.0], 1e-12)
