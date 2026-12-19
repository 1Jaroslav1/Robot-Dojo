import numpy as np


def _log_rot(C):
    c = np.clip((np.trace(C) - 1) / 2, -1.0, 1.0)
    th = np.arccos(c)
    v = np.array([C[2, 1] - C[1, 2], C[0, 2] - C[2, 0], C[1, 0] - C[0, 1]])
    if th < 1e-12:
        return 0.5 * v
    return th / (2 * np.sin(th)) * v


def hand_eye(As, Bs):
    As = [np.asarray(A, float) for A in As]
    Bs = [np.asarray(B, float) for B in Bs]
    alpha = np.array([_log_rot(A[:3, :3]) for A in As])
    beta = np.array([_log_rot(B[:3, :3]) for B in Bs])
    H = beta.T @ alpha
    U, _, Vt = np.linalg.svd(H)
    D = np.diag([1.0, 1.0, np.sign(np.linalg.det(Vt.T @ U.T))])
    Cx = Vt.T @ D @ U.T
    M = np.vstack([A[:3, :3] - np.eye(3) for A in As])
    b = np.concatenate([Cx @ B[:3, 3] - A[:3, 3] for A, B in zip(As, Bs)])
    rx = np.linalg.lstsq(M, b, rcond=None)[0]
    X = np.eye(4)
    X[:3, :3] = Cx
    X[:3, 3] = rx
    return X
