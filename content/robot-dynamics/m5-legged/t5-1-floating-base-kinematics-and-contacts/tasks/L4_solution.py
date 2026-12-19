import numpy as np

def quat_to_rot(qt):
    """Rotation matrix C (body -> world) of a unit Hamilton quaternion (w, x, y, z)."""
    w, x, y, z = np.asarray(qt, float) / np.linalg.norm(qt)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])

def Rx(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])

def Ry(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

def skew(v):
    return np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])


def _leg_body(model, i, a, f, k):
    l1, l2 = model["l1"], model["l2"]
    e = np.array([0.0, 0.0, -1.0])
    inner = l1 * e + Ry(k) @ (l2 * e)
    p = np.asarray(model["hips"][i], float) + Rx(a) @ Ry(f) @ inner
    # joint axes and points in the body frame (all revolute)
    hip = np.asarray(model["hips"][i], float)
    ax_a = np.array([1.0, 0, 0])
    ax_f = Rx(a) @ np.array([0, 1.0, 0])
    knee = hip + Rx(a) @ Ry(f) @ (l1 * e)
    Jl = np.column_stack([np.cross(ax_a, p - hip), np.cross(ax_f, p - hip), np.cross(ax_f, p - knee)])
    return p, Jl


def foot_positions_3d(q, model):
    q = np.asarray(q, float)
    C = quat_to_rot(q[3:7])
    return np.array([q[:3] + C @ _leg_body(model, i, *q[7 + 3 * i:10 + 3 * i])[0] for i in range(4)])


def contact_jacobian_3d(q, model):
    q = np.asarray(q, float)
    C = quat_to_rot(q[3:7])
    J = np.zeros((12, 18))
    for i in range(4):
        pb, Jl = _leg_body(model, i, *q[7 + 3 * i:10 + 3 * i])
        rows = slice(3 * i, 3 * i + 3)
        J[rows, 0:3] = np.eye(3)
        J[rows, 3:6] = -skew(C @ pb)
        J[rows, 6 + 3 * i:9 + 3 * i] = C @ Jl
    return J


def joint_rates_for_base_twist(q, model, twist):
    Jc = contact_jacobian_3d(q, model)
    tw = np.asarray(twist, float)
    qd = np.linalg.lstsq(Jc[:, 6:], -Jc[:, :6] @ tw, rcond=None)[0]
    return np.concatenate([tw, qd])
