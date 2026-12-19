import numpy as np


def attitude_torque(rpy, omega, rpy_des, J, k_angle, k_rate):
    e = np.asarray(rpy_des, float) - np.asarray(rpy, float)
    e = (e + np.pi) % (2 * np.pi) - np.pi
    w = np.asarray(omega, float); J = np.asarray(J, float)
    w_d = np.asarray(k_angle, float) * e
    return J @ (np.asarray(k_rate, float) * (w_d - w)) + np.cross(w, J @ w)
