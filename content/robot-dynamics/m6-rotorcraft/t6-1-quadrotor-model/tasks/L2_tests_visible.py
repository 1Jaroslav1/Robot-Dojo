import numpy as np


def test_hover_gives_equal_thrusts():
    f = rotor_forces([9.81, 0, 0, 0], 0.2, 0.02)
    close(f, [2.4525] * 4, 1e-9)
