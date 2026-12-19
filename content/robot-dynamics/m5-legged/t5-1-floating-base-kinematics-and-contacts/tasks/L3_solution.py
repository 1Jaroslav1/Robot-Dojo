import numpy as np

def _d(phi):
    """Unit vector of a segment at absolute angle phi (phi = 0 points straight down)."""
    return np.array([np.sin(phi), -np.cos(phi)])

def _rot(th):
    c, s = np.cos(th), np.sin(th)
    return np.array([[c, -s], [s, c]])

def _perp(v):
    """Rotate a planar (x, z) vector by +90 degrees: d/dphi of R(phi) v."""
    return np.array([-v[1], v[0]])


def _leg_points(q, model, i):
    q = np.asarray(q, float)
    base = q[:2]
    th, a, b = q[2], q[3 + 2 * i], q[4 + 2 * i]
    hip = base + _rot(th) @ np.asarray(model["hips"][i], float)
    knee = hip + model["l1"] * _d(th + a)
    foot = knee + model["l2"] * _d(th + a + b)
    return base, hip, knee, foot


def foot_positions(q, model):
    """(4, 2) array of world foot positions (x, z), legs LF, RF, LH, RH."""
    return np.array([_leg_points(q, model, i)[3] for i in range(4)])


def contact_jacobian(q, model, stance=(0, 1, 2, 3)):
    """(2*len(stance), 11) stacked contact Jacobian of the stance feet."""
    J = np.zeros((2 * len(stance), 11))
    for r, i in enumerate(stance):
        base, hip, knee, foot = _leg_points(q, model, i)
        rows = slice(2 * r, 2 * r + 2)
        J[rows, 0:2] = np.eye(2)
        J[rows, 2] = _perp(foot - base)        # theta rotates everything below the base
        J[rows, 3 + 2 * i] = _perp(foot - hip)  # hip joint
        J[rows, 4 + 2 * i] = _perp(foot - knee) # knee joint
    return J


def nullspace_basis(J, tol=1e-9):
    """Orthonormal basis N (n, n - rank J) of the null space of J."""
    J = np.atleast_2d(np.asarray(J, float))
    _, s, Vt = np.linalg.svd(J)
    rank = int(np.sum(s > tol * max(1.0, s[0] if s.size else 0.0)))
    return Vt[rank:].T


def joint_rates_for_base_motion(q, model, v_base):
    """Full velocity u (11,) with u[:3] = v_base and J_c u = 0 (all four feet fixed)."""
    Jc = contact_jacobian(q, model)
    vb = np.asarray(v_base, float)
    qd_j = np.linalg.lstsq(Jc[:, 3:], -Jc[:, :3] @ vb, rcond=None)[0]
    return np.concatenate([vb, qd_j])
