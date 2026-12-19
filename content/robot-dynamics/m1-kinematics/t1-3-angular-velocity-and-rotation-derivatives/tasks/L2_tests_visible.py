import numpy as np


def test_one_step_from_identity():
    C1 = step_rotmat(np.eye(3), [0.0, 0.0, 1.0], 0.1)
    close(C1, [[1, -0.1, 0], [0.1, 1, 0], [0, 0, 1]], 1e-12)
    close(step_quat([1.0, 0, 0, 0], [0.0, 0.0, 1.0], 0.1), [1, 0, 0, 0.05], 1e-12)
