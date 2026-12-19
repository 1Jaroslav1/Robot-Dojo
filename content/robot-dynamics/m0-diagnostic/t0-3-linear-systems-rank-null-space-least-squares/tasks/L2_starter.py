import numpy as np


def design_matrix(x):
    """Columns [x, 1] for the model y = a x + b, shape (N, 2)."""
    raise NotImplementedError


def fit_normal(x, y):
    """(a, b) from the normal equations A^T A p = A^T y (np.linalg.solve). Raise ValueError if A^T A is singular."""
    raise NotImplementedError


def fit_lstsq(x, y):
    """(a, b) from np.linalg.lstsq."""
    raise NotImplementedError


def fit_pinv(x, y):
    """(a, b) = pinv(A) @ y. For a rank-deficient A this is the minimum-norm solution."""
    raise NotImplementedError


def fit_weighted(x, y, w):
    """Weighted least squares: minimise sum_i w_i (a x_i + b - y_i)^2 with w_i >= 0."""
    raise NotImplementedError


def residual(x, y, p):
    """r = y - A p for p = (a, b)."""
    raise NotImplementedError
