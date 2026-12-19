import numpy as np


def euler_zyx_to_quat(z, y, x):
    cz, sz = np.cos(z / 2), np.sin(z / 2)
    cy, sy = np.cos(y / 2), np.sin(y / 2)
    cx, sx = np.cos(x / 2), np.sin(x / 2)
    q = np.array([
        cz * cy * cx + sz * sy * sx,
        cz * cy * sx - sz * sy * cx,
        cz * sy * cx + sz * cy * sx,
        sz * cy * cx - cz * sy * sx,
    ])
    return -q if q[0] < 0 else q
