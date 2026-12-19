import numpy as np

def _ref_feet(q, model):
    q = np.asarray(q, float)
    out = []
    for i in range(4):
        th, a, b = q[2], q[3 + 2 * i], q[4 + 2 * i]
        c, s = np.cos(th), np.sin(th)
        hx, hz = model["hips"][i]
        hip = q[:2] + np.array([c * hx - s * hz, s * hx + c * hz])
        p1, p2 = th + a, th + a + b
        foot = hip + model["l1"] * np.array([np.sin(p1), -np.cos(p1)]) + model["l2"] * np.array([np.sin(p2), -np.cos(p2)])
        out.append(foot)
    return np.array(out)

def _fd_jac(q, model, stance, eps=1e-6):
    q = np.asarray(q, float)
    J = np.zeros((2 * len(stance), q.size))
    for k in range(q.size):
        dq = np.zeros(q.size); dq[k] = eps
        fp, fm = _ref_feet(q + dq, model), _ref_feet(q - dq, model)
        J[:, k] = ((fp - fm)[list(stance)] / (2 * eps)).ravel()
    return J

MODEL = {"hips": [(0.3, 0.0), (0.3, 0.0), (-0.3, 0.0), (-0.3, 0.0)], "l1": 0.25, "l2": 0.25}
Q0 = np.array([0.0, 0.4, 0.0, 0.4, -0.8, 0.4, -0.8, 0.4, -0.8, 0.4, -0.8])

def test_feet_nominal():
    close(foot_positions(Q0, MODEL), _ref_feet(Q0, MODEL), 1e-9)

def test_jacobian_nominal():
    close(contact_jacobian(Q0, MODEL), _fd_jac(Q0, MODEL, (0, 1, 2, 3)), 1e-6)
