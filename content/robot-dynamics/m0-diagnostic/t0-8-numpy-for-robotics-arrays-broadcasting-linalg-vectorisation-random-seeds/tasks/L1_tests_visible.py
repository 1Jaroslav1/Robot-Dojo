import numpy as np


def test_grid_values():
    a = make_grid()
    assert np.asarray(a).shape == (4, 3), "the grid must have shape (4, 3)"
    close(a, np.arange(12).reshape(4, 3), 0)
    close(second_column(a), [1, 4, 7, 10], 0)
