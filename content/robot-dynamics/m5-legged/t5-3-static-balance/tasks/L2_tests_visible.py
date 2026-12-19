import numpy as np
FEET = np.array([[0.3, 0.15, 0], [0.3, -0.15, 0], [-0.3, 0.15, 0], [-0.3, -0.15, 0]])

def _A(feet, com):
    P = np.asarray(feet, float)[:, :2]; c = np.asarray(com, float)[:2]
    return np.vstack([np.ones(len(P)), P[:, 1] - c[1], P[:, 0] - c[0]])

def test_symmetric():
    close(distribute_weight(FEET, (0, 0, 0.45), 1.0), [2.4525] * 4, 1e-9)
