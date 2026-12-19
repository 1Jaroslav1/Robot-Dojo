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

def _jc(q, model):
    return _fd_jac(q, model, (0, 1, 2, 3), 1e-7)

def test_nullspace_dim_simple():
    N = np.asarray(nullspace_basis(np.array([[1.0, 0, 0], [0, 1.0, 0]])))
    assert N.shape == (3, 1), f"shape {N.shape}"

def test_base_up():
    u = np.asarray(joint_rates_for_base_motion(Q0, MODEL, [0.0, 0.1, 0.0]))
    close(u[:3], [0.0, 0.1, 0.0], 1e-12)
    close(_jc(Q0, MODEL) @ u, np.zeros(8), 1e-6)
