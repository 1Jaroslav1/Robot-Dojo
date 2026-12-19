import numpy as np

_V32L4_TABLE = [
    {"p": [0, 0, 0], "axis": [0, 0, 1], "m": 1.0, "c": [0.5, 0, 0], "I": np.zeros((3, 3))},
]


def test_single_point_mass_about_z():
    # point mass 1 kg at radius 0.5 m around a vertical axis: M = m r^2 = 0.25, no gravity torque
    close(mass_matrix(_V32L4_TABLE, [0.3]), [[0.25]], 1e-12)
    close(gravity_vector(_V32L4_TABLE, [0.3], [0, 0, -9.81]), [0.0], 1e-12)
