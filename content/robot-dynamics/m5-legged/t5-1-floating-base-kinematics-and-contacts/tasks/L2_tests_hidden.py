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

RNG = np.random.default_rng(51)
M2 = {"hips": [(0.35, -0.05), (0.33, 0.02), (-0.28, -0.04), (-0.31, 0.03)], "l1": 0.3, "l2": 0.27}

def _rand_q():
    return np.concatenate([[0.2, 0.5], RNG.uniform(-0.3, 0.3, 1), RNG.uniform(-1.0, 1.0, 8)])

def test_feet_random():
    for _ in range(3):
        q = _rand_q()
        close(np.asarray(foot_positions(q, M2)), _ref_feet(q, M2), 1e-9)

def test_jacobian_full_stance():
    for _ in range(3):
        q = _rand_q()
        J = np.asarray(contact_jacobian(q, M2))
        assert J.shape == (8, 11), f"shape {J.shape}"
        close(J, _fd_jac(q, M2, (0, 1, 2, 3)), 1e-6)

def test_partial_stance_order():
    q = _rand_q()
    J = np.asarray(contact_jacobian(q, M2, stance=(3, 0)))
    assert J.shape == (4, 11), f"shape {J.shape}"
    close(J, _fd_jac(q, M2, (3, 0)), 1e-6)

def test_leg_sparsity():
    J = np.asarray(contact_jacobian(_rand_q(), M2))
    for i in range(4):
        rows = J[2 * i:2 * i + 2]
        other = [3 + k for k in range(8) if k // 2 != i]
        close(rows[:, other], np.zeros((2, 6)), 1e-12)
