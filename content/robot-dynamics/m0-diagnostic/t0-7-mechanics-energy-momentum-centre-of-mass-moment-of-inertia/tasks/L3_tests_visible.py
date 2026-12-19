import numpy as np


def test_sixty_degrees():
    close(bottom_speed(1.0, np.pi / 3), np.sqrt(9.81), 1e-9)
    close(bottom_tension(1.0, 1.0, np.pi / 3), 2 * 9.81, 1e-9)
