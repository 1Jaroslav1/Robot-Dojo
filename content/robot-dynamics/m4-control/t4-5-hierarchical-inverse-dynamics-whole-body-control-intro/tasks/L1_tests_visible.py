import numpy as np


def test_lesson_example():
    A, b = task_to_ls([[1.0, 1.0, 0.0]], [0.5], [2.5])
    close(b, [2.0], 1e-12)
    close(solve_ls(A, b), [1.0, 1.0, 0.0], 1e-9)
