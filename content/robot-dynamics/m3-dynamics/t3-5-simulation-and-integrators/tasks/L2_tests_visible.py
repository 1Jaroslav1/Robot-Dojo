import numpy as np


def test_symplectic_uses_new_velocity():
    q, qd = step("symplectic", 1.0, 0.0, 0.1)
    qd_ref = -0.981 * np.sin(1.0)
    close([q, qd], [1.0 + 0.1 * qd_ref, qd_ref], 1e-12)
