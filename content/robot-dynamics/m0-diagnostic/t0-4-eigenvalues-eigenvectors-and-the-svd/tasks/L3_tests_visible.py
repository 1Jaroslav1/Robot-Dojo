import numpy as np


def test_reconstructs_2x3():
    A = np.array([[3.0, 2.0, 2.0], [2.0, 3.0, -2.0]])
    U, s, Vt = svd_via_eig(A)
    close(s, [5.0, 3.0], 1e-12)
    close(np.asarray(U) @ np.diag(s) @ np.asarray(Vt), A, 1e-12)
