import numpy as np


def skew(a):
    """a: shape (3,) -> [a]x of shape (3, 3); a: shape (N, 3) -> stack of shape (N, 3, 3)."""
    raise NotImplementedError


def unskew(S):
    """Inverse of skew. S: (3, 3) -> (3,); S: (N, 3, 3) -> (N, 3).
    Uses only the skew-symmetric part (S - S^T) / 2, so a slightly noisy S still works."""
    raise NotImplementedError


def cross_batch(A, B):
    """Row-wise cross products of two (N, 3) arrays, computed as skew(A) @ B[..., None]."""
    raise NotImplementedError
