import numpy as np


def test_grid_values():
    a = make_grid()
    assert isinstance(a, np.ndarray) and a.shape == (4, 3), "make_grid must return a (4, 3) ndarray"
    assert np.issubdtype(a.dtype, np.integer), "make_grid should hold integers"
    close(a, np.arange(12).reshape(4, 3), 0)


def test_second_column_is_view():
    a = make_grid()
    c = second_column(a)
    assert c.shape == (4,), "second_column must return shape (4,)"
    close(c, [1, 4, 7, 10], 0)
    assert np.shares_memory(a, c), "second_column should be a view (basic slicing)"
    c[0] = 100
    assert a[0, 1] == 100, "writing through the view should change the original"


def test_transpose_is_view():
    a = make_grid()
    t = transpose(a)
    assert t.shape == (3, 4)
    close(t, np.arange(12).reshape(4, 3).T, 0)
    assert np.shares_memory(a, t), "transpose should be a view"


def test_fancy_rows_is_copy():
    a = make_grid()
    r = rows_0_and_2(a)
    close(r, [[0, 1, 2], [6, 7, 8]], 0)
    assert not np.shares_memory(a, r), "fancy indexing makes a copy"
    r[0, 0] = 99
    assert a[0, 0] == 0, "changing the copy must not change the original"


def test_random_float_array():
    rng = np.random.default_rng(801)
    a = rng.normal(size=(6, 5))
    close(second_column(a), a[:, 1], 0)
    close(transpose(a), a.T, 0)
    close(rows_0_and_2(a), a[[0, 2]], 0)
    assert np.shares_memory(a, second_column(a)) and np.shares_memory(a, transpose(a))
    assert not np.shares_memory(a, rows_0_and_2(a))


def test_copy_report():
    r = copy_report()
    expected = {"second_column": False, "transpose": False, "fancy_rows": True, "flatten": True, "ravel_contiguous": False}
    for k, v in expected.items():
        assert k in r, f"missing key {k}"
        assert bool(r[k]) == v, f"{k}: expected {'copy' if v else 'view'}"
