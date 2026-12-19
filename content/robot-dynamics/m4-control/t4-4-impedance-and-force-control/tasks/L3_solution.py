import numpy as np


def hybrid_controller(q, dq, x_d, dx_d, ddx_d, F_meas, F_d, model):
    q = np.asarray(q, float); dq = np.asarray(dq, float)
    M = model["M"](q); b = model["b"](q, dq); J = model["J"](q)
    x = model["fk"](q); v = J @ dq
    # motion along x (critically damped, wn = 20), only damping along the normal
    a = np.array([ddx_d + 40.0 * (dx_d - v[0]) + 400.0 * (x_d - x[0]), -30.0 * v[1]])
    Minv_JT = np.linalg.solve(M, J.T)
    Lam = np.linalg.inv(J @ Minv_JT)
    F = Lam @ (a - model["Jdot_dq"](q, dq)) + Lam @ (Minv_JT.T @ b)
    # force along the normal: feed-forward F_d plus proportional force feedback
    F[1] += -(F_d + 1.0 * (F_d - F_meas))
    return J.T @ F + model["g"](q)
