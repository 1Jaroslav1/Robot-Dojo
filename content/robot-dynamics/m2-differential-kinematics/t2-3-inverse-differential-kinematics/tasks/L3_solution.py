import numpy as np


def fk_2r(q, l1=1.0, l2=1.0):
    return np.array([l1 * np.cos(q[0]) + l2 * np.cos(q[0] + q[1]),
                     l1 * np.sin(q[0]) + l2 * np.sin(q[0] + q[1])])


def jac_2r(q, l1=1.0, l2=1.0):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def adaptive_lambda(sigma_min, eps=0.05, lam_max=0.1):
    if sigma_min >= eps:
        return 0.0
    return float(lam_max * np.sqrt(1.0 - (sigma_min / eps) ** 2))


def adaptive_dls_solve(J, xdot, eps=0.05, lam_max=0.1):
    J = np.asarray(J, float)
    U, S, Vt = np.linalg.svd(J, full_matrices=False)
    lam = adaptive_lambda(S[-1], eps, lam_max)
    gains = np.array([s / (s * s + lam * lam) if s * s + lam * lam > 0 else 0.0 for s in S])
    return Vt.T @ (gains * (U.T @ np.asarray(xdot, float)))


def track_line_adaptive(q0, p_start, p_end, T, dt, eps=0.05, lam_max=0.1, K=10.0):
    p_start, p_end = np.asarray(p_start, float), np.asarray(p_end, float)
    N = int(round(T / dt))
    vd = (p_end - p_start) / T
    q = np.array(q0, float)
    keys = ["t", "q", "x", "xd", "qdot", "lam"]
    out = {k: [] for k in keys}
    for k in range(N):
        t = k * dt
        x = fk_2r(q)
        xd = p_start + t / T * (p_end - p_start)
        J = jac_2r(q)
        lam = adaptive_lambda(np.linalg.svd(J, compute_uv=False)[-1], eps, lam_max)
        qd = adaptive_dls_solve(J, vd + K * (xd - x), eps, lam_max)
        for key, val in zip(keys, [t, q.copy(), x, xd, qd, lam]):
            out[key].append(val)
        q = q + dt * qd
    return {k: np.array(v) for k, v in out.items()}
