import numpy as np


def test_gravity_horizontal():
    # stretched out along +x: g = [(2+1)*9.81*0.6 + 1*9.81*0.4, 1*9.81*0.4]
    close(gravity(np.zeros(2)), [21.582, 3.924], 1e-3)


def test_gravity_vertical_is_zero():
    close(gravity(np.array([np.pi / 2, 0.0])), [0.0, 0.0], 1e-9)
