import numpy as np


def osc_torque(J, M, dJdq, b, g, x, dx, x_d, dx_d, ddx_d, Kp, Kd):
    J = np.asarray(J, float); M = np.asarray(M, float)
    Minv_JT = np.linalg.solve(M, J.T)
    Lam = np.linalg.inv(J @ Minv_JT)
    a = np.asarray(ddx_d, float) + Kd @ (np.asarray(dx_d, float) - dx) + Kp @ (np.asarray(x_d, float) - x)
    F = Lam @ (a - dJdq) + Lam @ (Minv_JT.T @ (np.asarray(b, float) + np.asarray(g, float)))
    return Lam, J.T @ F
