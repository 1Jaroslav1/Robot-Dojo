import numpy as np


def ctc(q, dq, q_d, dq_d, ddq_d, model, Kp, Kd):
    q = np.asarray(q, float); dq = np.asarray(dq, float); n = len(q)
    Kp = Kp * np.eye(n) if np.isscalar(Kp) else np.asarray(Kp, float)
    Kd = Kd * np.eye(n) if np.isscalar(Kd) else np.asarray(Kd, float)
    v = np.asarray(ddq_d, float) + Kd @ (np.asarray(dq_d, float) - dq) + Kp @ (np.asarray(q_d, float) - q)
    return model["M"](q) @ v + model["b"](q, dq) + model["g"](q)


def rms_sweep(simulate, deltas):
    out = []
    for d in deltas:
        t, q, q_d = simulate(d)
        out.append(np.sqrt(np.mean((np.asarray(q) - np.asarray(q_d)) ** 2)))
    return np.array(out)
