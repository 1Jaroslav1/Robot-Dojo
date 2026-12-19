import numpy as np


def test_plan_case():
    close(center_of_mass([2.0, 1.0], [[1.0, 0.0], [0.0, 3.0]]), [2 / 3, 1.0], 1e-12)
