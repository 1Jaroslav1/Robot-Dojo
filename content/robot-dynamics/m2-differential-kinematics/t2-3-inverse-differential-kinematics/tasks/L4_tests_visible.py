import numpy as np


def test_scale_simple():
    close(scale_joint_rates([2.0, -1.0], [1.0, 1.0]), [1.0, -0.5], 1e-12)
    close(clamp_joint_rates([2.0, -1.0], [1.0, 1.0]), [1.0, -1.0], 1e-12)
