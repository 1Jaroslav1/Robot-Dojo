import numpy as np


def test_exact_line():
    x = np.linspace(0, 1, 5)
    y = 2 * x - 1
    for f in (fit_normal, fit_lstsq, fit_pinv):
        close(f(x, y), [2, -1], 1e-12)
