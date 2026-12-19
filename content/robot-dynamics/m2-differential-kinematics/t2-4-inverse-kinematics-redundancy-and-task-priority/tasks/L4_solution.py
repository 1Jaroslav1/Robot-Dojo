import numpy as np


def _pinv_abs(A, tol):
    """Pseudo-inverse that drops singular values below an absolute tolerance."""
    U, S, Vt = np.linalg.svd(A, full_matrices=False)
    inv = np.array([1.0 / s if s > tol else 0.0 for s in S])
    return (Vt.T * inv) @ U.T


def task_priority_step(tasks, rcond=1e-6):
    J1, x1 = tasks[0]
    J1 = np.asarray(J1, float)
    n = J1.shape[1]
    Jp = _pinv_abs(J1, rcond * np.linalg.norm(J1, 2))
    qd = Jp @ np.asarray(x1, float)
    N = np.eye(n) - Jp @ J1
    for Jk, xk in tasks[1:]:
        Jk = np.asarray(Jk, float)
        JN = Jk @ N
        JNp = _pinv_abs(JN, rcond * np.linalg.norm(Jk, 2))
        qd = qd + JNp @ (np.asarray(xk, float) - Jk @ qd)
        N = N - JNp @ JN
    return qd
