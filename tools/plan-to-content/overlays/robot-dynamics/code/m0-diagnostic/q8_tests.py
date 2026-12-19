import numpy as np


def test_small_example():
    X = np.array([[1.0, 2.0, 3.0], [3.0, 6.0, 9.0]])
    close(center_columns(X), [[-1.0, -2.0, -3.0], [1.0, 2.0, 3.0]], 1e-9)


def test_random_columns_have_zero_mean():
    rng = np.random.default_rng(0)
    X = rng.normal(size=(50, 4)) + 7.0
    Y = np.asarray(center_columns(X))
    close(Y.mean(axis=0), np.zeros(4), 1e-9)
    close(X - Y, np.broadcast_to(X.mean(axis=0), X.shape), 1e-9)


def test_input_not_modified():
    X = np.array([[1.0, 2.0], [3.0, 4.0]])
    center_columns(X)
    close(X, [[1.0, 2.0], [3.0, 4.0]], 0.0)
