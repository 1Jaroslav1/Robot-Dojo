import numpy as np


def test_product_rule():
    d = Dual(3.0, 1.0) * Dual(3.0, 1.0)  # x*x at x = 3
    close([d.val, d.der], [9.0, 6.0], 1e-12)
