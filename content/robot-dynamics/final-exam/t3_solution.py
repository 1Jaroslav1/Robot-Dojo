import numpy as np

# ---- provided model of the vertical 2R arm (x-y plane, gravity -y); do not change ----
G = 9.81
NOMINAL = dict(m1=2.0, m2=1.5, l1=0.6, lc1=0.3, lc2=0.25, I1=0.06, I2=0.03)


def model_M(q, p=NOMINAL):
    c2 = np.cos(q[1])
    m11 = p["I1"] + p["I2"] + p["m1"] * p["lc1"]**2 + p["m2"] * (p["l1"]**2 + p["lc2"]**2 + 2 * p["l1"] * p["lc2"] * c2)
    m12 = p["I2"] + p["m2"] * (p["lc2"]**2 + p["l1"] * p["lc2"] * c2)
    m22 = p["I2"] + p["m2"] * p["lc2"]**2
    return np.array([[m11, m12], [m12, m22]])


def model_b(q, dq, p=NOMINAL):
    h = p["m2"] * p["l1"] * p["lc2"] * np.sin(q[1])
    return np.array([-h * (2 * dq[0] * dq[1] + dq[1]**2), h * dq[0]**2])


def model_g(q, p=NOMINAL):
    g2 = p["m2"] * p["lc2"] * G * np.cos(q[0] + q[1])
    return np.array([(p["m1"] * p["lc1"] + p["m2"] * p["l1"]) * G * np.cos(q[0]) + g2, g2])
# ---- end of provided model ----


def computed_torque(q, dq, q_d, dq_d, ddq_d, kp=100.0, kd=20.0):
    """Joint torque (shape (2,)) of the computed-torque controller built on the provided model:
    tau = M(q) (ddq_d + kd (dq_d - dq) + kp (q_d - q)) + b(q, dq) + g(q)."""
    q, dq = np.asarray(q, float), np.asarray(dq, float)
    v = np.asarray(ddq_d, float) + kd * (np.asarray(dq_d, float) - dq) + kp * (np.asarray(q_d, float) - q)
    return model_M(q) @ v + model_b(q, dq) + model_g(q)
