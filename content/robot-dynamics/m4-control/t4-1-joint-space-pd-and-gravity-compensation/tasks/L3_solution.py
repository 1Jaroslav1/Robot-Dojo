import numpy as np


def lyapunov(dq, e, M, Kp):
    dq = np.asarray(dq, float); e = np.asarray(e, float)
    return 0.5 * dq @ M @ dq + 0.5 * e @ Kp @ e


def lyapunov_rate(dq, Kd):
    dq = np.asarray(dq, float)
    return -dq @ Kd @ dq


def simulate_V(q0, dq0, q_d, Kp, Kd, T, dt, model):
    q = np.array(q0, float); dq = np.array(dq0, float); q_d = np.asarray(q_d, float)
    N = int(round(T / dt))
    V = [lyapunov(dq, q_d - q, model["M"](q), Kp)]
    for _ in range(N):
        M = model["M"](q); b = model["b"](q, dq); g = model["g"](q)
        tau = Kp @ (q_d - q) - Kd @ dq + g
        dq = dq + dt * np.linalg.solve(M, tau - b - g)
        q = q + dt * dq
        V.append(lyapunov(dq, q_d - q, model["M"](q), Kp))
    return np.arange(N + 1) * dt, np.array(V)
