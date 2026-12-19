import numpy as np


def _minor(A, i, j):
    rows = [r for r in range(3) if r != i]
    cols = [c for c in range(3) if c != j]
    a, b = A[rows[0], cols[0]], A[rows[0], cols[1]]
    c, d = A[rows[1], cols[0]], A[rows[1], cols[1]]
    return a * d - b * c


def det3(A):
    A = np.asarray(A, float)
    return float(sum((-1) ** j * A[0, j] * _minor(A, 0, j) for j in range(3)))


def adjugate3(A):
    A = np.asarray(A, float)
    C = np.array([[(-1) ** (i + j) * _minor(A, i, j) for j in range(3)] for i in range(3)])
    return C.T


def inv3(A, rtol=1e-12):
    A = np.asarray(A, float)
    d = det3(A)
    scale = float(np.max(np.abs(A)))
    if abs(d) <= rtol * scale ** 3:
        raise ValueError("matrix is singular to working precision")
    return adjugate3(A) / d
