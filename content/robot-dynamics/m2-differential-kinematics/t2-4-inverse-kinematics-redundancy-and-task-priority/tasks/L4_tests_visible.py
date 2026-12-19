import numpy as np


def test_single_task_is_pseudo_inverse():
    J = np.array([[1.0, 2.0, 0.0], [0.0, 1.0, 1.0]])
    x = np.array([0.5, -0.2])
    close(task_priority_step([(J, x)]), np.linalg.pinv(J) @ x, 1e-12)
