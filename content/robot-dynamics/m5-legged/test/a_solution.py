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


def contact_jacobian(q, model):
    """(2 * n_legs, 3 + n_legs * n_links) stacked foot Jacobian."""
    q = np.asarray(q, float)
    hips, links = model["hips"], model["links"]
    nl, nj = len(hips), len(links)
    J = np.zeros((2 * nl, 3 + nl * nj))
    for i in range(nl):
        base = q[:2]
        pts = [base + _rot(q[2]) @ np.asarray(hips[i], float)]   # joint points
        phi = q[2]
        for j in range(nj):
            phi = phi + q[3 + i * nj + j]
            pts.append(pts[-1] + links[j] * _d(phi))
        foot = pts[-1]
        rows = slice(2 * i, 2 * i + 2)
        J[rows, 0:2] = np.eye(2)
        J[rows, 2] = _perp(foot - base)
        for j in range(nj):
            J[rows, 3 + i * nj + j] = _perp(foot - pts[j])
    return J
