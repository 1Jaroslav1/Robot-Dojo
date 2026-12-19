import numpy as np


def _mat(K, n):
    return K * np.eye(n) if np.isscalar(K) else np.asarray(K, float)


def osc_controller(q, dq, x_d, dx_d, ddx_d, model, Kp, Kd, Kn):
    q = np.asarray(q, float); dq = np.asarray(dq, float); n = len(q)
    M = model["M"](q); b = model["b"](q, dq); g = model["g"](q)
    J = model["J"](q); k = J.shape[0]
    x = model["fk"](q); dx = J @ dq
    a = np.asarray(ddx_d, float) + _mat(Kd, k) @ (np.asarray(dx_d, float) - dx) + _mat(Kp, k) @ (np.asarray(x_d, float) - x)
    Minv_JT = np.linalg.solve(M, J.T)
    Lam = np.linalg.inv(J @ Minv_JT)
    F = Lam @ (a - model["Jdot_dq"](q, dq)) + Lam @ (Minv_JT.T @ b)
    Jbar = Minv_JT @ Lam
    NT = np.eye(n) - J.T @ Jbar.T
    return J.T @ F + g + NT @ (-_mat(Kn, n) @ dq)
