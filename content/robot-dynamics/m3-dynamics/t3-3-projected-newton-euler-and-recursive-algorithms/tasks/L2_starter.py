import numpy as np


def rnea_planar(links, q, qd, qdd, g=9.81):
    n = len(links)
    tau = np.zeros(n)
    # TODO: forward pass (velocities, accelerations), backward pass (forces, moments)
    return tau
