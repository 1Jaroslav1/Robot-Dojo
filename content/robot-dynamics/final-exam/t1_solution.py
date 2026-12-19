import numpy as np

H = 0.5   # height of the shoulder above the base frame origin [m]
L0 = 0.3  # length of the outer link when the prismatic joint is at q3 = 0 [m]
E = 0.1   # tool offset along the negative local z axis of the last link [m]


def _rz(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]])


def _ry(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]])


def fk(q):
    """Return T_IE (4x4) of the RRP arm for q = (q1, q2, q3)."""
    q1, q2, q3 = q
    C = _rz(q1) @ _ry(q2)
    p = np.array([0.0, 0.0, H]) + C @ np.array([L0 + q3, 0.0, -E])
    T = np.eye(4)
    T[:3, :3] = C
    T[:3, 3] = p
    return T


def jacobian(q):
    """Geometric Jacobian in the world frame, J = [J_P; J_R] (6x3)."""
    q1, q2, q3 = q
    p = fk(q)[:3, 3]
    shoulder = np.array([0.0, 0.0, H])
    n1 = np.array([0.0, 0.0, 1.0])
    n2 = _rz(q1) @ np.array([0.0, 1.0, 0.0])
    n3 = _rz(q1) @ _ry(q2) @ np.array([1.0, 0.0, 0.0])
    J = np.zeros((6, 3))
    J[:3, 0] = np.cross(n1, p - shoulder)
    J[3:, 0] = n1
    J[:3, 1] = np.cross(n2, p - shoulder)
    J[3:, 1] = n2
    J[:3, 2] = n3
    return J
