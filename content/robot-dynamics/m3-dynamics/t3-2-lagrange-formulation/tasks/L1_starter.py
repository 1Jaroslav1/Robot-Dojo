from __future__ import annotations
import numpy as np


def pendulum_qdd(q: float, qd: float, tau: float, m: float, l: float, g: float = 9.81) -> float:
    # TODO: solve m l^2 qdd + m g l sin q = tau for qdd
    return 0.0


def pendulum_tau(q: float, qdd: float, m: float, l: float, g: float = 9.81) -> float:
    # TODO
    return 0.0


def pendulum_energy(q: float, qd: float, m: float, l: float, g: float = 9.81) -> float:
    # TODO: T + U, U = 0 at the pivot
    return 0.0
