import numpy as np
FEET = np.array([[0.3, 0.15, 0], [0.3, -0.15, 0], [-0.3, 0.15, 0], [-0.3, -0.15, 0]])
COM = np.array([0.0, 0.0, 0.4])

def test_can_stand_around_limit():
    a = np.arctan(0.6)
    assert can_stand(a - 0.02, 0.6, FEET, COM, 10.0)
    assert not can_stand(a + 0.02, 0.6, FEET, COM, 10.0)

def test_max_slope_matches_atan_mu():
    for mu in (0.3, 0.6):
        close(max_slope(mu, FEET, COM, 10.0), np.arctan(mu), np.radians(0.3))

def test_mass_independent():
    close(max_slope(0.6, FEET, COM, 40.0), np.arctan(0.6), np.radians(0.3))

def test_tipping_limit():
    close(max_slope(1.0, FEET, COM, 10.0), np.arctan(0.3 / 0.4), np.radians(0.3))
