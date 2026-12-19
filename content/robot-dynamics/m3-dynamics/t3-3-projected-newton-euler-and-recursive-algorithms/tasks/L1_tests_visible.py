import numpy as np


def test_jacobians_at_zero():
    J1, J2 = link_jacobians_2r([0.0, 0.0], 1.0, 1.0)
    close(J1, [[0.0, 0.0], [1.0, 0.0]], 1e-12)
    close(J2, [[0.0, 0.0], [2.0, 1.0]], 1e-12)
