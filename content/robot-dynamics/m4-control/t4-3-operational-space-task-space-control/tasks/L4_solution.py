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
    NT = np.eye(n) - J.T @ (Minv_JT @ Lam).T
    return J.T @ F + g + NT @ (-_mat(Kn, n) @ dq)


def kinematic_controller(q, dq, x_d, dx_d, model, Kp, Kd):
    q = np.asarray(q, float); dq = np.asarray(dq, float)
    Jp = np.linalg.pinv(model["J"](q))
    dq_ref = Jp @ np.asarray(dx_d, float)
    dq_err = Jp @ (np.asarray(x_d, float) - model["fk"](q))
    return Kp * dq_err + Kd * (dq_ref - dq) + model["g"](q)
