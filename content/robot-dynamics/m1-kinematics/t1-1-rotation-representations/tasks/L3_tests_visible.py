import numpy as np


def test_i_times_j_is_k():
    close(quat_mul([0, 1, 0, 0], [0, 0, 1, 0]), [0, 0, 0, 1], 1e-12)


def test_slerp_endpoints():
    q0 = np.array([1.0, 0, 0, 0])
    q1 = np.array([np.sqrt(0.5), 0, 0, np.sqrt(0.5)])
    close(slerp(q0, q1, 0.0), q0, 1e-12)
    close(slerp(q0, q1, 1.0), q1, 1e-12)
