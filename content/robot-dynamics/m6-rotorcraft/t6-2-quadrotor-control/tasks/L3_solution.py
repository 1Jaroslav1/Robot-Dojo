import numpy as np


def hat(w):
    return np.array([[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]], float)


def vee(S):
    return np.array([S[2, 1], S[0, 2], S[1, 0]], float)


def attitude_error(R, R_d):
    R = np.asarray(R, float); R_d = np.asarray(R_d, float)
    return 0.5 * vee(R_d.T @ R - R.T @ R_d)


def so3_control(R, omega, R_d, J, kR, kW):
    omega = np.asarray(omega, float); J = np.asarray(J, float)
    return -kR * attitude_error(R, R_d) - kW * omega + np.cross(omega, J @ omega)


def desired_rotation(a_des, yaw, g=9.81):
    f = np.asarray(a_des, float) + np.array([0.0, 0.0, g])
    T = float(np.linalg.norm(f))
    b3 = f / T
    b1c = np.array([np.cos(yaw), np.sin(yaw), 0.0])
    b2 = np.cross(b3, b1c); b2 /= np.linalg.norm(b2)
    b1 = np.cross(b2, b3)
    return np.column_stack([b1, b2, b3]), T
