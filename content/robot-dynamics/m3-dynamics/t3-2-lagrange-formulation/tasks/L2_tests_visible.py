import numpy as np


def test_M_stretched_out():
    # q2 = 0, m1 = m2 = 1, l1 = l2 = 1 -> M = [[5, 2], [2, 1]]
    close(M_2r([0.3, 0.0], 1.0, 1.0, 1.0, 1.0), [[5.0, 2.0], [2.0, 1.0]], 1e-12)


def test_gravity_horizontal():
    close(g_2r([0.0, 0.0], 1.0, 1.0, 1.0, 1.0), [3 * 9.81, 9.81], 1e-12)
