import numpy as np


def test_rank_one_of_diag():
    close(low_rank(np.diag([3.0, 1.0]), 1), [[3, 0], [0, 0]], 1e-12)


def test_storage():
    close(storage_ratio(100, 100, 10), 0.201, 1e-12)
