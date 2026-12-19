import numpy as np

def _q2R(qt):
    w, x, y, z = np.asarray(qt, float) / np.linalg.norm(qt)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
                     [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                     [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])

def _qmul(a, b):
    w1, x1, y1, z1 = a; w2, x2, y2, z2 = b
    return np.array([w1*w2 - x1*x2 - y1*y2 - z1*z2, w1*x2 + x1*w2 + y1*z2 - z1*y2,
                     w1*y2 - x1*z2 + y1*w2 + z1*x2, w1*z2 + x1*y2 - y1*x2 + z1*w2])

def _rx(a):
    c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])

def _ry(a):
    c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])

def _ref_feet3(q, model):
    q = np.asarray(q, float); C = _q2R(q[3:7]); out = []
    for i in range(4):
        a, f, k = q[7 + 3 * i:10 + 3 * i]
        pb = np.asarray(model["hips"][i], float) + _rx(a) @ _ry(f) @ (np.array([0, 0, -model["l1"]]) + _ry(k) @ np.array([0, 0, -model["l2"]]))
        out.append(q[:3] + C @ pb)
    return np.array(out)

def _fd_jac3(q, model, eps=1e-6):
    q = np.asarray(q, float); J = np.zeros((12, 18))
    for k in range(18):
        qp, qm = q.copy(), q.copy()
        if k < 3:
            qp[k] += eps; qm[k] -= eps
        elif k < 6:
            e = np.zeros(3); e[k - 3] = eps / 2
            qp[3:7] = _qmul(np.concatenate([[np.cos(eps / 2)], np.sin(eps / 2) * np.eye(3)[k - 3]]), q[3:7])
            qm[3:7] = _qmul(np.concatenate([[np.cos(eps / 2)], -np.sin(eps / 2) * np.eye(3)[k - 3]]), q[3:7])
        else:
            qp[k + 1] += eps; qm[k + 1] -= eps
        J[:, k] = ((_ref_feet3(qp, model) - _ref_feet3(qm, model)) / (2 * eps)).ravel()
    return J

MODEL3 = {"hips": [(0.3, 0.15, 0.0), (0.3, -0.15, 0.0), (-0.3, 0.15, 0.0), (-0.3, -0.15, 0.0)], "l1": 0.3, "l2": 0.3}
Q3 = np.concatenate([[0, 0, 0.45], [1, 0, 0, 0], np.tile([0.0, 0.6, -1.2], 4)])

def test_feet_identity():
    close(foot_positions_3d(Q3, MODEL3), _ref_feet3(Q3, MODEL3), 1e-9)

def test_jacobian_identity():
    close(contact_jacobian_3d(Q3, MODEL3), _fd_jac3(Q3, MODEL3), 1e-6)
