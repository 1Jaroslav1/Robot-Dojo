import numpy as np


def test_given_configuration():
    close(jacobian_2r((0.0, np.pi / 2)), [[-1, -1], [1, 0]], 1e-9)


def test_J_GIVEN():
    assert J_GIVEN is not None, "set J_GIVEN"
    close(J_GIVEN, [[-1, -1], [1, 0]], 1e-6)
