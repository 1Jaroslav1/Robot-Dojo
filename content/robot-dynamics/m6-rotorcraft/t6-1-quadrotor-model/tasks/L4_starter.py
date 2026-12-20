from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray


def quat_mul(a, b):
    w1, x1, y1, z1 = a
    w2, x2, y2, z2 = b
    return np.array([w1*w2 - x1*x2 - y1*y2 - z1*z2,
                     w1*x2 + x1*w2 + y1*z2 - z1*y2,
                     w1*y2 - x1*z2 + y1*w2 + z1*x2,
                     w1*z2 + x1*y2 - y1*x2 + z1*w2])


def quat_to_rot(q):
    w, x, y, z = q
    return np.array([[1 - 2*(y*y + z*z), 2*(x*y - w*z), 2*(x*z + w*y)],
                     [2*(x*y + w*z), 1 - 2*(x*x + z*z), 2*(y*z - w*x)],
                     [2*(x*z - w*y), 2*(y*z + w*x), 1 - 2*(x*x + y*y)]])


def rigid_body_step(state, f, params, dt, f_ext=None):
    """Provided: RK4 step of the L3 model. f = 4 rotor thrusts (N).
    f_ext(v) -> extra world-frame force (N), evaluated inside every RK4 stage.
    Uses params m, g, J, L and c = b / k."""
    m, g = params["m"], params["g"]
    J = np.asarray(params["J"], float); Ji = np.linalg.inv(J)
    d = params["L"] / np.sqrt(2.0); c = params["b"] / params["k"]
    wr = np.array([[1, 1, 1, 1], [-d, d, d, -d], [-d, -d, d, d], [-c, c, -c, c]]) @ np.asarray(f, float)

    def F(s):
        v, q, w = s[3:6], s[6:10], s[10:13]
        a = wr[0] / m * quat_to_rot(q / np.linalg.norm(q))[:, 2] - np.array([0, 0, g])
        if f_ext is not None:
            a = a + np.asarray(f_ext(v), float) / m
        return np.concatenate([v, a, 0.5 * quat_mul(q, np.r_[0.0, w]), Ji @ (wr[1:] - np.cross(w, J @ w))])

    s = np.asarray(state, float)
    k1 = F(s); k2 = F(s + dt / 2 * k1); k3 = F(s + dt / 2 * k2); k4 = F(s + dt * k3)
    n = s + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    n[6:10] /= np.linalg.norm(n[6:10])
    return n


def saturate(omega_cmd: ArrayLike, omega_min: int, omega_max: int) -> NDArray[np.float64]:
    """Clip each commanded rotor speed into [omega_min, omega_max].

    Args:
        omega_cmd: shape (4,)

    Returns:
        shape (4,)
    """
    # TODO
    raise NotImplementedError("saturate")


def rotor_lag_step(
    omega: NDArray[np.float64],
    omega_cmd: NDArray[np.float64],
    tau_m: float,
    dt: float,
) -> NDArray[np.float64]:
    """Exact step of the first-order motor model d(omega)/dt = (omega_cmd - omega) / tau_m.

    Args:
        omega: shape (4,)
        omega_cmd: shape (4,)

    Returns:
        shape (4,)
    """
    # TODO: omega_cmd + (omega - omega_cmd) * exp(-dt / tau_m)
    raise NotImplementedError("rotor_lag_step")


def drag_force(v: ArrayLike, wind: ArrayLike, c_d: float) -> NDArray[np.float64]:
    """Linear aerodynamic drag on the body (world frame): -c_d * (v - wind).

    Args:
        v: shape (3,)
        wind: shape (3,)

    Returns:
        shape (3,)
    """
    # TODO
    raise NotImplementedError("drag_force")


def step_full(
    state: NDArray[np.float64],
    omega: NDArray[np.float64],
    omega_cmd: NDArray[np.float64],
    params: dict,
    dt: float,
) -> tuple[NDArray[np.float64], NDArray[np.float64]]:
    """Saturate the command, advance the motors, then advance the body with
    thrusts k * omega_next**2 and drag. Returns (state_next, omega_next).

    Args:
        state: shape (N,), where N can be any size
        omega: shape (4,)
        omega_cmd: shape (4,)

    Returns:
        ((13,), (4,))
    """
    # TODO: use saturate, rotor_lag_step, drag_force and rigid_body_step
    raise NotImplementedError("step_full")
