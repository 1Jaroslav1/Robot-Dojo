import numpy as np


def test_value_at_90_deg():
    assert abs(det_jacobian_2r((0.0, np.pi / 2), 1.0, 1.0) - 1.0) < 1e-9
