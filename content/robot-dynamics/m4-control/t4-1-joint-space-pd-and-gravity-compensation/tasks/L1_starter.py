from __future__ import annotations
import numpy as np

G = 9.81


def critical_pd_gains(m: float, l: float, omega_n: float) -> tuple[float, float]:
    """Pendulum: point mass m [kg] on a massless rod of length l [m].
    Return (Kp, Kd) so that the gravity-compensated loop has natural
    frequency omega_n [rad/s] and damping ratio zeta = 1."""
    # TODO: inertia I = m l^2, then Kp = ..., Kd = ...
    return 0.0, 0.0


def pd_gravity_torque(
    q: float,
    dq: float,
    q_d: float,
    Kp: float,
    Kd: float,
    m: float,
    l: float,
) -> float:
    """tau = Kp (q_d - q) - Kd dq + g(q), with q measured from the +x axis
    (gravity along -y, so g(q) = m G l cos q)."""
    # TODO
    return 0.0
