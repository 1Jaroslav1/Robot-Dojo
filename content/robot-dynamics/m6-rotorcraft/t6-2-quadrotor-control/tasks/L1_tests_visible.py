import numpy as np


def test_pitch_gives_g_theta():
    A, B = hover_linearisation(1.0, 0.01)
    close(A[3, 2], 9.81, 1e-12)
