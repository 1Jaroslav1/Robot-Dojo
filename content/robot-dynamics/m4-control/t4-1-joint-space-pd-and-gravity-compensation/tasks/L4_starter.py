from __future__ import annotations
from collections.abc import Callable
import numpy as np


def make_pid(Kp: float, Ki: float, Kd: float, tau_max: float, dt: float) -> Callable:
    """Return a function step(q, dq, q_d) -> tau for ONE joint:
        u = Kp e + Ki * integral(e) - Kd dq,   e = q_d - q
        tau = clip(u, -tau_max, tau_max)
    with anti-windup: stop integrating while the output is saturated and the
    error would push it further into saturation (or use back-calculation).
    The function is called once per control period dt."""
    state = {"i": 0.0}

    def step(q, dq, q_d):
        e = q_d - q
        u = Kp * e + Ki * state["i"] - Kd * dq
        state["i"] += e * dt          # naive integrator: winds up while saturated
        return u                      # TODO: saturate and add anti-windup

    return step
