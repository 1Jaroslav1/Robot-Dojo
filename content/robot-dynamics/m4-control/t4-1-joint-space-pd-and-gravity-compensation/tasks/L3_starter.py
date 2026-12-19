import numpy as np


def lyapunov(dq, e, M, Kp):
    """V = 1/2 dq^T M dq + 1/2 e^T Kp e   (e = q_d - q)."""
    # TODO
    return 0.0


def lyapunov_rate(dq, Kd):
    """dV/dt along the PD + gravity-compensation closed loop (constant q_d)."""
    # TODO
    return 0.0


def simulate_V(q0, dq0, q_d, Kp, Kd, T, dt, model):
    """Simulate PD + gravity compensation on the arm given by `model`
    (model["M"](q), model["b"](q, dq), model["g"](q)) with semi-implicit Euler:
        tau = Kp (q_d - q) - Kd dq + g(q)
        ddq = M^-1 (tau - b - g);  dq += dt ddq;  q += dt dq
    Return (t, V): arrays of length N + 1, N = round(T / dt); V[0] is the
    initial state, V[k] the state after k steps."""
    # TODO
    return np.zeros(1), np.zeros(1)
