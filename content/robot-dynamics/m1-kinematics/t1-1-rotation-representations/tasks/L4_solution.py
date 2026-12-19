import numpy as np


def rotmat_to_quat_robust(C):
    C = np.asarray(C, float)
    tr = C[0, 0] + C[1, 1] + C[2, 2]
    k = int(np.argmax([tr, C[0, 0], C[1, 1], C[2, 2]]))
    if k == 0:
        w = 0.5 * np.sqrt(max(0.0, 1 + tr))
        q = [w, (C[2, 1] - C[1, 2]) / (4 * w), (C[0, 2] - C[2, 0]) / (4 * w), (C[1, 0] - C[0, 1]) / (4 * w)]
    elif k == 1:
        x = 0.5 * np.sqrt(max(0.0, 1 + 2 * C[0, 0] - tr))
        q = [(C[2, 1] - C[1, 2]) / (4 * x), x, (C[0, 1] + C[1, 0]) / (4 * x), (C[0, 2] + C[2, 0]) / (4 * x)]
    elif k == 2:
        y = 0.5 * np.sqrt(max(0.0, 1 + 2 * C[1, 1] - tr))
        q = [(C[0, 2] - C[2, 0]) / (4 * y), (C[0, 1] + C[1, 0]) / (4 * y), y, (C[1, 2] + C[2, 1]) / (4 * y)]
    else:
        z = 0.5 * np.sqrt(max(0.0, 1 + 2 * C[2, 2] - tr))
        q = [(C[1, 0] - C[0, 1]) / (4 * z), (C[0, 2] + C[2, 0]) / (4 * z), (C[1, 2] + C[2, 1]) / (4 * z), z]
    q = np.array(q)
    q /= np.linalg.norm(q)
    return -q if q[0] < 0 else q
