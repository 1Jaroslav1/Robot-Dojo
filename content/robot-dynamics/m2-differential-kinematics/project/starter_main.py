import numpy as np

# ---------------- robot model (given) ----------------
# 7-DoF iiwa-like arm, classic DH: T_i = Rz(q_i) Tz(d_i) Tx(a_i) Rx(alpha_i), a_i = 0
DH_D = [0.34, 0.0, 0.4, 0.0, 0.4, 0.0, 0.126]
DH_ALPHA = [-np.pi / 2, np.pi / 2, np.pi / 2, -np.pi / 2, -np.pi / 2, np.pi / 2, 0.0]
Q_MAX = np.radians([170, 120, 170, 120, 170, 120, 175])
Q_MIN = -Q_MAX
QD_MAX = np.array([1.71, 1.71, 1.75, 2.27, 2.44, 3.14, 3.14])


def _dh(theta, d, alpha):
    ct, st, ca, sa = np.cos(theta), np.sin(theta), np.cos(alpha), np.sin(alpha)
    return np.array([[ct, -st * ca, st * sa, 0.0],
                     [st, ct * ca, -ct * sa, 0.0],
                     [0.0, sa, ca, d],
                     [0.0, 0.0, 0.0, 1.0]])


def fk_jacobian(q):
    """Return (T_0E 4x4, geometric Jacobian 6x7 in the world frame, [J_P; J_R])."""
    T = np.eye(4)
    z, p = [], []
    for i in range(7):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        T = T @ _dh(q[i], DH_D[i], DH_ALPHA[i])
    J = np.zeros((6, 7))
    for i in range(7):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def rotvec(R):
    """Rotation vector (axis * angle) of a rotation matrix."""
    c = np.clip((np.trace(R) - 1.0) / 2.0, -1.0, 1.0)
    th = np.arccos(c)
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if th < 1e-9:
        return 0.5 * v
    return th / (2.0 * np.sin(th)) * v


# ---------------- your controller ----------------
# Fill in the two functions below. You may add helpers and module-level gains.


def manipulability(J):
    """Manipulability index w = sqrt(det(J J^T))."""
    # TODO
    raise NotImplementedError


def controller_step(q, ref, dt):
    """Return the joint-rate command qdot (shape (7,)) for one control step.

    ref is a dict with the desired pose and twist at this instant:
      ref["p"] (3,), ref["R"] (3, 3), ref["v"] (3,), ref["w"] (3,)  (world frame)
    The simulator integrates q <- q + dt * qdot.
    Use damped least squares, task-space feedback and null-space joint-limit avoidance.
    """
    # TODO
    return np.zeros(7)
