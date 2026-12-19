import numpy as np


def quat_to_rot(q):
    """Provided: rotation matrix (body -> world) of a unit quaternion (w, x, y, z)."""
    w, x, y, z = q
    return np.array([[1 - 2*(y*y + z*z), 2*(x*y - w*z), 2*(x*z + w*y)],
                     [2*(x*y + w*z), 1 - 2*(x*x + z*z), 2*(y*z - w*x)],
                     [2*(x*z - w*y), 2*(y*z + w*x), 1 - 2*(x*x + y*y)]])


def allocation_matrix(L, c):
    """Provided: X-configuration mixer, [T, tau_x, tau_y, tau_z] = A @ [f1, f2, f3, f4]."""
    d = L / np.sqrt(2.0)
    return np.array([[1, 1, 1, 1], [-d, d, d, -d], [-d, -d, d, d], [-c, c, -c, c]], float)


class RacingController:
    """Fly through the gates in order.

    params: dict with m, g, J (3x3), L, c, f_max (per-rotor thrust limit, N)
    gates:  (6, 3) array of gate centres (world frame, metres), in flying order
    """

    def __init__(self, params, gates):
        self.p = params
        self.gates = np.asarray(gates, float)
        # TODO: gains, active-gate index, integrator, reference generator state

    def update(self, t, state, dt):
        """state = [p(3), v(3), q(4, w first), omega_body(3)]. Return 4 rotor thrusts (N)."""
        # TODO 1: reference: a point that moves toward the active gate at a limited speed;
        #         switch to the next gate when you are close to the current one
        # TODO 2: position PID (+ reference velocity feed-forward) -> desired acceleration a
        # TODO 3: desired attitude from a + g e_z (T6.2 L3), thrust T = m (a + g e_z) . b3
        # TODO 4: SO(3) attitude torque, then rotor thrusts = inv(A) @ [T, tau]
        raise NotImplementedError("RacingController.update")
