import numpy as np


def implicit_euler_step(x, v, dt, m, k, c):
    # TODO: solve the linear backward-Euler update for (x_new, v_new)
    return x + dt * v, v + dt * (-k * x - c * v) / m   # this is explicit Euler: unstable here


def choose_integrator():
    return "explicit-euler"  # TODO: pick and justify
