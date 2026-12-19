import numpy as np


def test_needs_a_row_swap():
    d, X = gauss_jordan([[0.0, 1.0], [1.0, 0.0]])
    close(d, -1.0, 1e-15)
    close(X, [[0, 1], [1, 0]], 1e-15)


def test_hilbert_3():
    close(hilbert_inverse_exact(3), [[9, -36, 30], [-36, 192, -180], [30, -180, 180]], 0)
