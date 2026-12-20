from __future__ import annotations
import numpy as np


def implicit_euler_step(
    x: float,
    v: float,
    dt: float,
    m: float,
    k: float,
    c: float,
) -> tuple[float, float]:
    # TODO: solve the linear backward-Euler update for (x_new, v_new)
    return x + dt * v, v + dt * (-k * x - c * v) / m   # this is explicit Euler: unstable here


def choose_integrator() -> str:
    return "explicit-euler"  # TODO: pick and justify
