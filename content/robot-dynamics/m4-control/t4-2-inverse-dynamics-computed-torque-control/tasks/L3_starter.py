import numpy as np


def ctc(q, dq, q_d, dq_d, ddq_d, model, Kp, Kd):
    """Computed-torque control (as in L2). The grader hands you a model whose
    masses are wrong by a factor (1 + delta); the plant keeps the true masses."""
    # TODO
    return np.zeros(len(q))


def rms_sweep(simulate, deltas):
    """simulate(delta) runs your ctc on the 3-DoF arm with model masses scaled
    by (1 + delta) and returns (t, q, q_d): arrays of shape (N,), (N, 3), (N, 3).
    Return an array with the tracking RMS for each delta:
        rms = sqrt(mean over all samples and joints of (q - q_d)^2)."""
    # TODO
    return np.zeros(len(deltas))
