import numpy as np


def test_rms_of_fake_runs():
    def fake(delta):
        t = np.linspace(0, 1, 5)
        q = np.zeros((5, 3)); q_d = np.full((5, 3), delta)
        return t, q, q_d
    close(rms_sweep(fake, [0.0, 0.1, -0.2]), [0.0, 0.1, 0.2], 1e-12)
