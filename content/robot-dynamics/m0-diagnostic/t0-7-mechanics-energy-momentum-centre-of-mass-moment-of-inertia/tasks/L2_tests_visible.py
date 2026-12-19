import numpy as np


def test_closed_forms():
    close(rod_inertia_center(2.0, 1.0), 1 / 6, 1e-12)
    close(rod_inertia_end(2.0, 1.0), 2 / 3, 1e-12)
