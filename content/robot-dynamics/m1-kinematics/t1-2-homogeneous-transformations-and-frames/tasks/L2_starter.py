import numpy as np


def inv_T(T):
    """Closed-form inverse of a 4x4 homogeneous transform. Do not call np.linalg.inv."""
    T = np.asarray(T, float)
    C, r = T[:3, :3], T[:3, 3]
    out = np.eye(4)
    out[:3, :3] = C.T
    # TODO: the translation part is still missing
    return out
