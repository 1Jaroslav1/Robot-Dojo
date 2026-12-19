import numpy as np


def matmul(A, B):
    """Product of an (m, n) and an (n, p) matrix with the row-times-column rule, written with loops
    (no @, np.dot, np.matmul or np.einsum). Raise ValueError if the inner sizes differ."""
    raise NotImplementedError


def commutator(A, B):
    """Return AB - BA for two square matrices of the same size."""
    raise NotImplementedError


def square_image(M):
    """Images of the unit-square corners (0,0), (1,0), (1,1), (0,1) under the 2x2 map M, as a (4, 2) array."""
    raise NotImplementedError


def signed_area(M):
    """Signed area of the image of the unit square under the 2x2 map M (shoelace formula on square_image)."""
    raise NotImplementedError
