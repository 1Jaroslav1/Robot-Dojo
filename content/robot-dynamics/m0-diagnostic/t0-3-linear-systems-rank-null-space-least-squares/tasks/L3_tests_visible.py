import numpy as np


def test_qr_small():
    A = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]])
    Q, R = householder_qr(A)
    close(np.asarray(Q) @ np.asarray(R), A, 1e-12)
    close(np.asarray(Q).T @ np.asarray(Q), np.eye(2), 1e-12)


def test_back_substitution():
    close(back_substitution([[2.0, 1.0], [0.0, 4.0]], [4.0, 8.0]), [1.0, 2.0], 1e-15)
