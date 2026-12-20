from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

# ---- provided model of the vertical 2R arm (x-y plane, gravity -y); do not change ----
G = 9.81
NOMINAL = dict(m1=2.0, m2=1.5, l1=0.6, lc1=0.3, lc2=0.25, I1=0.06, I2=0.03)


def model_M(q, p=NOMINAL):
    c2 = np.cos(q[1])
    m11 = p["I1"] + p["I2"] + p["m1"] * p["lc1"]**2 + p["m2"] * (p["l1"]**2 + p["lc2"]**2 + 2 * p["l1"] * p["lc2"] * c2)
    m12 = p["I2"] + p["m2"] * (p["lc2"]**2 + p["l1"] * p["lc2"] * c2)
    m22 = p["I2"] + p["m2"] * p["lc2"]**2
    return np.array([[m11, m12], [m12, m22]])


def model_b(q, dq, p=NOMINAL):
    h = p["m2"] * p["l1"] * p["lc2"] * np.sin(q[1])
    return np.array([-h * (2 * dq[0] * dq[1] + dq[1]**2), h * dq[0]**2])


def model_g(q: NDArray[np.float64], p=NOMINAL) -> NDArray[np.float64]:
    """Args:
        q: shape (2,)

    Returns:
        shape (2,)
    """
    g2 = p["m2"] * p["lc2"] * G * np.cos(q[0] + q[1])
    return np.array([(p["m1"] * p["lc1"] + p["m2"] * p["l1"]) * G * np.cos(q[0]) + g2, g2])
# ---- end of provided model ----


def computed_torque(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    q_d: NDArray[np.float64],
    dq_d: NDArray[np.float64],
    ddq_d: NDArray[np.float64],
    kp: float = 100.0,
    kd: float = 20.0,
) -> NDArray[np.float64]:
    """Joint torque, shape (2,), that makes the tracking error obey
    e_dd + kd e_d + kp e = 0 when the model is exact (e = q_d - q).
    Use model_M, model_b and model_g with their default (nominal) parameters.

    Args:
        q: shape (2,)
        dq: shape (2,)
        q_d: shape (2,)
        dq_d: shape (2,)
        ddq_d: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    raise NotImplementedError
