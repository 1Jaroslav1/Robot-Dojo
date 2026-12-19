import numpy as np

def distribute_weight(feet, com, mass, g=9.81):
    """Vertical foot forces f (4,), minimum-norm solution of the balance equations."""
    P = np.asarray(feet, float)[:, :2]
    c = np.asarray(com, float)[:2]
    A = np.vstack([np.ones(len(P)), P[:, 1] - c[1], P[:, 0] - c[0]])
    b = np.array([mass * g, 0.0, 0.0])
    return np.linalg.pinv(A) @ b
