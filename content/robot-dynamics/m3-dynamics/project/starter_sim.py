"""Project 3, part 2: the simulator. Uses rnea and crba from the model file."""
import numpy as np


def forward_dynamics(links, q, qd, tau, payload=0.0, g=9.81):
    """qdd = M^-1 (tau - b - g), with b + g = rnea(q, qd, 0)."""
    # TODO
    return np.zeros(len(links))


def semi_implicit_step(links, q, qd, tau, dt, payload=0.0, g=9.81):
    """Velocity first, then position with the new velocity. Returns (q_new, qd_new)."""
    # TODO
    return np.asarray(q, float), np.asarray(qd, float)


def simulate(links, q0, qd0, dt, T, payload=0.0, g=9.81):
    """No actuation, no friction. Returns (t, Q, QD), Q and QD of shape (N + 1, n), N = round(T / dt)."""
    N = int(round(T / dt)); n = len(links)
    Q = np.zeros((N + 1, n)); QD = np.zeros((N + 1, n))
    Q[0], QD[0] = q0, qd0
    # TODO: loop with semi_implicit_step and zero torque
    return np.arange(N + 1) * dt, Q, QD
