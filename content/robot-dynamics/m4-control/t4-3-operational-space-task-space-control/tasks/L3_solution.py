import numpy as np


def _mat(K, n):
    return K * np.eye(n) if np.isscalar(K) else np.asarray(K, float)


def osc_pose_controller(q, dq, x_d, model, Kp, Kd, q_post, Kq, Dq):
    q = np.asarray(q, float); dq = np.asarray(dq, float); n = len(q)
    M = model["M"](q); b = model["b"](q, dq); g = model["g"](q); J = model["J"](q); k = J.shape[0]
    e = np.asarray(x_d, float) - model["fk"](q)
    e[2] = (e[2] + np.pi) % (2 * np.pi) - np.pi
    Minv_JT = np.linalg.solve(M, J.T)
    Lam = np.linalg.inv(J @ Minv_JT)
    F = Lam @ (_mat(Kp, k) @ e - _mat(Kd, k) @ (J @ dq) - model["Jdot_dq"](q, dq)) + Lam @ (Minv_JT.T @ b)
    NT = np.eye(n) - J.T @ (Minv_JT @ Lam).T
    tau0 = _mat(Kq, n) @ (np.asarray(q_post, float) - q) - _mat(Dq, n) @ dq
    return J.T @ F + g + NT @ tau0
