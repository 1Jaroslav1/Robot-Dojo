import numpy as np


def impedance_controller(q, dq, x0, model, K, D):
    q = np.asarray(q, float); dq = np.asarray(dq, float)
    J = model["J"](q)
    F = K @ (np.asarray(x0, float) - model["fk"](q)) - D @ (J @ dq)
    return J.T @ F + model["g"](q)
