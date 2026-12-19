import numpy as np


def _data(seed, n=50):
    rng = np.random.default_rng(seed)
    x = np.sort(rng.uniform(-2, 3, n))
    y = 1.7 * x - 0.4 + 0.05 * rng.normal(size=n)
    return x, y


def test_design_matrix():
    close(design_matrix([1.0, 2.0, 3.0]), [[1, 1], [2, 1], [3, 1]], 0)


def test_three_methods_agree_on_noisy_data():
    for seed in range(1001, 1011):
        x, y = _data(seed)
        pn, pl, pp = (np.asarray(f(x, y), float) for f in (fit_normal, fit_lstsq, fit_pinv))
        close(pn, pl, 1e-10)
        close(pp, pl, 1e-10)
        close(pl, [1.7, -0.4], 0.05)


def test_residual_orthogonal_to_columns():
    x, y = _data(1020)
    p = fit_lstsq(x, y)
    r = np.asarray(residual(x, y, p), float)
    A = np.column_stack([x, np.ones_like(x)])
    close(A.T @ r, [0, 0], 1e-10)                # r is orthogonal to the column space
    close(np.sum(r), 0.0, 1e-10)                 # a fitted intercept makes the residuals sum to zero
    # any other p gives a larger residual
    rng = np.random.default_rng(1021)
    for _ in range(20):
        q = np.asarray(p, float) + 0.01 * rng.normal(size=2)
        assert np.sum(np.asarray(residual(x, y, q)) ** 2) > np.sum(r ** 2)


def test_degenerate_data():
    x = np.full(10, 2.0)
    y = np.linspace(0, 1, 10)
    try:
        fit_normal(x, y)
    except ValueError:
        pass
    else:
        raise AssertionError("fit_normal must raise ValueError when all x are equal (A^T A singular)")
    p = np.asarray(fit_pinv(x, y), float)
    # A = [2, 1] repeated: minimum-norm solution of 2a + b = mean(y) is (2, 1) * mean(y) / 5
    close(p, np.array([2.0, 1.0]) * np.mean(y) / 5.0, 1e-12)


def test_weighted_matches_scaled_problem():
    rng = np.random.default_rng(1030)
    x, y = _data(1031)
    w = rng.uniform(0.1, 5.0, x.size)
    A = np.column_stack([x, np.ones_like(x)])
    ref = np.linalg.solve(A.T @ (w[:, None] * A), A.T @ (w * y))
    close(fit_weighted(x, y, w), ref, 1e-10)
    close(fit_weighted(x, y, np.ones_like(x)), fit_lstsq(x, y), 1e-10)
    close(fit_weighted(x, y, 7.5 * w), ref, 1e-10)          # scaling all weights changes nothing


def test_weighted_ignores_zero_weight_outliers():
    x = np.linspace(0, 1, 30)
    y = 3 * x + 1
    y[[3, 17, 25]] += np.array([40.0, -60.0, 25.0])          # outliers
    w = np.ones_like(x)
    w[[3, 17, 25]] = 0.0
    close(fit_weighted(x, y, w), [3, 1], 1e-10)
    p_plain = np.asarray(fit_lstsq(x, y), float)
    assert np.linalg.norm(p_plain - [3, 1]) > 1.0, "the unweighted fit should be ruined by the outliers"


def test_negative_weights_raise():
    try:
        fit_weighted([0.0, 1.0, 2.0], [0.0, 1.0, 2.0], [1.0, -1.0, 1.0])
    except ValueError:
        return
    raise AssertionError("negative weights must raise ValueError")
