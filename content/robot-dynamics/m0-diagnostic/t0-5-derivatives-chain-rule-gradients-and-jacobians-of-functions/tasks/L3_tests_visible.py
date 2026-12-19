import numpy as np


def test_forward_formula_on_cube():
    f = lambda x: np.array([x[0] ** 3])
    close(fd_jacobian(f, np.array([1.0]), 1e-2, "forward"), [[3.0301]], 1e-9)
    close(fd_jacobian(f, np.array([1.0]), 1e-2, "central"), [[3.0001]], 1e-9)
