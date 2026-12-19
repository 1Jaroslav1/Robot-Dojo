import numpy as np


def test_lesson_example():
    J = np.array([[-0.4, -0.4], [0.6, 0.0]])
    M = np.array([[2.0, 0.5], [0.5, 1.0]])
    close(task_inertia(J, M), [[6.25, 2.083333], [2.083333, 5.555556]], 1e-5)
