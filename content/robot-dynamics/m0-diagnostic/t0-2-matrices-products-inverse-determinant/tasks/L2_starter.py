import numpy as np


def det3(A):
    """Determinant of a 3x3 matrix by cofactor expansion along the first row."""
    raise NotImplementedError


def adjugate3(A):
    """Adjugate (transpose of the cofactor matrix) of a 3x3 matrix. Defined for singular A too."""
    raise NotImplementedError


def inv3(A, rtol=1e-12):
    """Inverse of a 3x3 matrix as adj(A) / det(A).
    Raise ValueError when |det A| <= rtol * ||A||_max ** 3 (singular or numerically singular)."""
    raise NotImplementedError
