import numpy as np


def make_grid():
    """4x3 integer array with the numbers 0..11, row by row."""
    raise NotImplementedError


def second_column(a):
    """Column 1 of a, as a view."""
    raise NotImplementedError


def transpose(a):
    """Transpose of a, as a view."""
    raise NotImplementedError


def rows_0_and_2(a):
    """Rows 0 and 2 of a, by fancy indexing."""
    raise NotImplementedError


def copy_report():
    """True = the operation makes a copy, False = it returns a view."""
    return {"second_column": True, "transpose": True, "fancy_rows": True, "flatten": True, "ravel_contiguous": True}
