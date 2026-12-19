import numpy as np


def test_one_kilogram():
    close(hover_thrust_per_rotor(1.0), 2.4525, 1e-9)


def test_scaling_with_mass_and_gravity():
    close(hover_thrust_per_rotor(2.0), 4.905, 1e-9)
    close(hover_thrust_per_rotor(0.5, g=3.71), 0.46375, 1e-9)


def test_hover_speed():
    k = 6e-6
    w = hover_rotor_speed(1.0, k)
    close(k * w ** 2, 2.4525, 1e-9)
    close(w, np.sqrt(2.4525 / k), 1e-6)
    assert w > 0, "speed must be positive"
