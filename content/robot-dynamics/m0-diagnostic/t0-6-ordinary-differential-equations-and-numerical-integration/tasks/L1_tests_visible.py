import numpy as np


def test_plan_value():
    close(solve_linear(-2.0, 3.0, 1.0), 0.40600585, 1e-8)
