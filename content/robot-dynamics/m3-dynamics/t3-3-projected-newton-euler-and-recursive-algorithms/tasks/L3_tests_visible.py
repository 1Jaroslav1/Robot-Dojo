import numpy as np

_V33L3_T = [{"p": [0, 0, 0], "axis": [0, 0, 1], "m": 1.0, "c": [0.5, 0, 0], "I": np.zeros((3, 3))}]


def test_point_mass_about_vertical_axis():
    close(crba(_V33L3_T, [0.2]), [[0.25]], 1e-12)
    close(rnea(_V33L3_T, [0.2], [0.0], [2.0], [0, 0, -9.81]), [0.5], 1e-12)
