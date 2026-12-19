import numpy as np


def test_lesson_example():
    J1 = np.array([[1.0, 0.0, 0.0]]); J2 = np.array([[1.0, 1.0, 0.0], [0.0, 0.0, 1.0]])
    close(nullspace_two_tasks(J1, [1.0], J2, [3.0, -1.0]), [1.0, 2.0, -1.0], 1e-9)
