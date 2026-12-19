import numpy as np


def test_hover_output():
    c = CascadedPID(1.0, 0.01)
    T, tau = c.control((0, 1, 0, 0, 0, 0), (0, 1), 0.005)
    close(T, 9.81, 1e-6)
    close(tau, 0.0, 1e-9)
