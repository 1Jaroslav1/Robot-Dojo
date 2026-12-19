import numpy as np


def test_one_kilogram():
    close(hover_thrust_per_rotor(1.0), 2.4525, 1e-9)
