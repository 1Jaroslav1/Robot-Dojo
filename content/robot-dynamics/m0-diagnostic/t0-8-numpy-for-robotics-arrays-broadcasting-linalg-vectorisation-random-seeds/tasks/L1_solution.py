import numpy as np


def make_grid():
    return np.arange(12).reshape(4, 3)


def second_column(a):
    return a[:, 1]


def transpose(a):
    return a.T


def rows_0_and_2(a):
    return a[[0, 2]]


def copy_report():
    return {"second_column": False, "transpose": False, "fancy_rows": True, "flatten": True, "ravel_contiguous": False}
