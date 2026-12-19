import numpy as np


def fk_2r(q, l1=1.0, l2=1.0):
    return np.array([l1 * np.cos(q[0]) + l2 * np.cos(q[0] + q[1]),
                     l1 * np.sin(q[0]) + l2 * np.sin(q[0] + q[1])])


def jac_2r(q, l1=1.0, l2=1.0):
    s1, c1 = np.sin(q[0]), np.cos(q[0])
    s12, c12 = np.sin(q[0] + q[1]), np.cos(q[0] + q[1])
    return np.array([[-l1 * s1 - l2 * s12, -l2 * s12], [l1 * c1 + l2 * c12, l2 * c12]])


def pinv_solve(J, xdot):
    return np.linalg.pinv(np.asarray(J, float)) @ np.asarray(xdot, float)


def dls_solve(J, xdot, lam):
    J = np.asarray(J, float)
    return J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(J.shape[0]), np.asarray(xdot, float))


def track_line_2r(q0, p_start, p_end, T, dt, method, lam=0.0, K=10.0):
    p_start, p_end = np.asarray(p_start, float), np.asarray(p_end, float)
    N = int(round(T / dt))
    vd = (p_end - p_start) / T
    q = np.array(q0, float)
    out = {k: [] for k in ["t", "q", "x", "xd", "qdot"]}
    for k in range(N):
        t = k * dt
        x = fk_2r(q)
        xd = p_start + t / T * (p_end - p_start)
        v = vd + K * (xd - x)
        qd = pinv_solve(jac_2r(q), v) if method == "pinv" else dls_solve(jac_2r(q), v, lam)
        for key, val in zip(["t", "q", "x", "xd", "qdot"], [t, q.copy(), x, xd, qd]):
            out[key].append(val)
        q = q + dt * qd
    return {k: np.array(v) for k, v in out.items()}
