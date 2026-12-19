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

RNG = np.random.default_rng(53)

def test_nullspace_properties():
    for m, n, r in [(8, 11, 8), (4, 11, 4), (5, 6, 3)]:
        J = RNG.normal(size=(m, r)) @ RNG.normal(size=(r, n))
        N = np.asarray(nullspace_basis(J))
        assert N.shape == (n, n - r), f"shape {N.shape} for rank {r}"
        close(J @ N, np.zeros((m, n - r)), 1e-9)
        close(N.T @ N, np.eye(n - r), 1e-9)

def test_contact_nullspace_dim():
    Jc = _jc(Q0, MODEL)
    assert np.asarray(nullspace_basis(Jc)).shape == (11, 3)
    assert np.asarray(nullspace_basis(Jc[[0, 1, 6, 7]])).shape == (11, 7)

def test_base_motion_many():
    M2 = {"hips": [(0.35, -0.05), (0.33, 0.02), (-0.28, -0.04), (-0.31, 0.03)], "l1": 0.3, "l2": 0.27}
    for _ in range(4):
        q = np.concatenate([[0.1, 0.45], RNG.uniform(-0.2, 0.2, 1), np.tile([0.5, -1.0], 4) + RNG.uniform(-0.2, 0.2, 8)])
        vb = RNG.normal(size=3) * [0.2, 0.1, 0.3]
        u = np.asarray(joint_rates_for_base_motion(q, M2, vb))
        assert u.shape == (11,), f"shape {u.shape}"
        close(u[:3], vb, 1e-12)
        close(_jc(q, M2) @ u, np.zeros(8), 1e-6)
