import numpy as np


def test_skew_of_123():
    close(skew([1, 2, 3]), [[0, -3, 2], [3, 0, -1], [-2, 1, 0]], 0)


def test_unskew_round_trip():
    close(unskew(skew([0.4, -1.0, 2.5])), [0.4, -1.0, 2.5], 1e-15)
