import numpy as np


def test_small_example():
    A = np.array([[3.0, 1.0], [4.0, 2.0], [0.0, 2.0]])
    for f in (cgs_qr, mgs_qr):
        Q, R = f(A)
        close(np.asarray(Q, float) @ np.asarray(R, float), A, 1e-12)
        close(R[0, 0], 5.0, 1e-12)
