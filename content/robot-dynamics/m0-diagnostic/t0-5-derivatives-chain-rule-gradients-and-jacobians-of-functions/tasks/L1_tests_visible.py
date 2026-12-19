import numpy as np


def test_sin_sum_example():
    # q1 = q2 = pi/6, qd = (1, 2): cos(pi/3) * 3 = 1.5
    close(d_sin_sum_dt(np.pi / 6, np.pi / 6, 1.0, 2.0), 1.5, 1e-12)


def test_gradient_example():
    close(grad_f(1.0, 0.0), [0.0, 2.0], 1e-12)
