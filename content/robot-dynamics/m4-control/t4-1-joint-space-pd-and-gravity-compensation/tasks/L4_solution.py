import numpy as np


def make_pid(Kp, Ki, Kd, tau_max, dt):
    state = {"i": 0.0}

    def step(q, dq, q_d):
        e = q_d - q
        u = Kp * e + Ki * state["i"] - Kd * dq
        tau = min(tau_max, max(-tau_max, u))
        # conditional integration (clamping): integrate only if not saturated,
        # or if the error drives the output back out of saturation
        if tau == u or e * u < 0:
            state["i"] += e * dt
        return tau

    return step
