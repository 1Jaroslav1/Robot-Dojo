import numpy as np

G = 9.81


def critical_pd_gains(m, l, omega_n):
    I = m * l ** 2
    return I * omega_n ** 2, 2.0 * I * omega_n


def pd_gravity_torque(q, dq, q_d, Kp, Kd, m, l):
    return Kp * (q_d - q) - Kd * dq + m * G * l * np.cos(q)
