import numpy as np


def design_matrix(x):
    x = np.asarray(x, float)
    return np.column_stack([x, np.ones_like(x)])


def fit_normal(x, y):
    A = design_matrix(x)
    G = A.T @ A
    # 2x2: singular exactly when all x are equal (or fewer than 2 points)
    if abs(np.linalg.det(G)) <= 1e-12 * max(np.max(np.abs(G)), 1.0) ** 2:
        raise ValueError("A^T A is singular: the data do not determine a line")
    return np.linalg.solve(G, A.T @ np.asarray(y, float))


def fit_lstsq(x, y):
    return np.linalg.lstsq(design_matrix(x), np.asarray(y, float), rcond=None)[0]


def fit_pinv(x, y):
    return np.linalg.pinv(design_matrix(x)) @ np.asarray(y, float)


def fit_weighted(x, y, w):
    w = np.asarray(w, float)
    if np.any(w < 0):
        raise ValueError("weights must be non-negative")
    s = np.sqrt(w)
    A = design_matrix(x) * s[:, None]
    return np.linalg.lstsq(A, np.asarray(y, float) * s, rcond=None)[0]


def residual(x, y, p):
    return np.asarray(y, float) - design_matrix(x) @ np.asarray(p, float)
