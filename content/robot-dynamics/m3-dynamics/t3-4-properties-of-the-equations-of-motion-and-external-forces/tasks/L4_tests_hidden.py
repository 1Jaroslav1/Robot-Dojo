import numpy as np


def _r34l4_spd(rng, n):
    A = rng.normal(size=(n, n)); return A @ A.T + n * np.eye(n)


def test_random_systems_satisfy_both_equations():
    rng = np.random.default_rng(171)
    for n, k in ((3, 1), (3, 2), (5, 2), (6, 3)):
        M = _r34l4_spd(rng, n); h = rng.normal(size=n); tau = rng.normal(size=n)
        Jc = rng.normal(size=(k, n)); jd = rng.normal(size=k)
        qdd, lam = constrained_dynamics(M, h, tau, Jc, jd)
        qdd = np.asarray(qdd, float); lam = np.asarray(lam, float)
        close(M @ qdd + h, tau + Jc.T @ lam, 1e-9)
        close(Jc @ qdd + jd, np.zeros(k), 1e-9)
        # closed form via the operational-space inertia
        Mi = np.linalg.inv(M)
        lam_ref = np.linalg.solve(Jc @ Mi @ Jc.T, -jd - Jc @ Mi @ (tau - h))
        close(lam, lam_ref, 1e-9)


def test_pinned_2r_carries_weight():
    rng = np.random.default_rng(172)
    for _ in range(4):
        q = rng.uniform(-np.pi, np.pi, 2); m1, m2 = rng.uniform(0.3, 3, 2); l1, l2 = rng.uniform(0.3, 1.2, 2)
        if abs(np.sin(q[1])) < 0.2:
            q[1] = 0.8
        s1, c1 = np.sin(q[0]), np.cos(q[0]); s12, c12 = np.sin(q.sum()), np.cos(q.sum())
        J = np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])
        gv = 9.81 * np.array([(m1 + m2) * l1 * c1 + m2 * l2 * c12, m2 * l2 * c12])
        tau = rng.normal(size=2)
        lam = np.asarray(pinned_2r_contact_force(q, m1, m2, l1, l2, tau), float)
        close(J.T @ lam, gv - tau, 1e-9)
