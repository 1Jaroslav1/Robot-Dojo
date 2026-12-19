import numpy as np
from math import factorial


def _S(a):
    return np.array([[0.0, -a[2], a[1]], [a[2], 0.0, -a[0]], [-a[1], a[0], 0.0]])


def test_skew_sq_matches_product():
    rng = np.random.default_rng(301)
    for a in rng.normal(size=(300, 3)) * 3:
        close(skew_sq(a), _S(a) @ _S(a), 1e-12)
        M = np.asarray(skew_sq(a), float)
        close(M, M.T, 0)                                   # symmetric
        close(np.trace(M), -2 * (a @ a), 1e-12)            # trace = -2|a|^2


def test_skew_power_closed_form_no_matrix_power():
    _orig = np.linalg.matrix_power

    def _blocked(*args, **kwargs):
        raise AssertionError("use the closed form from [a]x^3 = -|a|^2 [a]x, not np.linalg.matrix_power")
    rng = np.random.default_rng(302)
    cases = [(a, n) for a in rng.normal(size=(20, 3)) * 0.6 for n in range(0, 26)]
    refs = []
    for a, n in cases:
        P = np.eye(3)
        for _ in range(n):
            P = P @ _S(a)
        refs.append(P)
    np.linalg.matrix_power = _blocked
    try:
        for (a, n), ref in zip(cases, refs):
            got = np.asarray(skew_power(a, n), float)
            scale = max(1.0, float(np.max(np.abs(ref))))
            close(got / scale, ref / scale, 1e-11)
    finally:
        np.linalg.matrix_power = _orig


def test_skew_power_small_cases_and_unit_axis():
    u = np.array([0.0, 0.6, 0.8])
    close(skew_power(u, 0), np.eye(3), 0)
    close(skew_power(u, 1), _S(u), 1e-15)
    close(skew_power(u, 3), -_S(u), 1e-15)           # unit axis: [u]^3 = -[u]
    close(skew_power(u, 4), -(_S(u) @ _S(u)), 1e-15)
    close(skew_power(u, 5), _S(u), 1e-15)


def test_rodrigues_coeffs_limits():
    A0, B0 = rodrigues_coeffs(0.0)
    close([A0, B0], [1.0, 0.5], 0)
    for t in [1e-12, 1e-8, 1e-6, 1e-4, 1e-3]:
        A, B = rodrigues_coeffs(t)
        refA = 1 - t * t / 6 + t ** 4 / 120 - t ** 6 / 5040
        refB = 0.5 - t * t / 24 + t ** 4 / 720 - t ** 6 / 40320
        assert abs(A - refA) <= 1e-14 and abs(B - refB) <= 1e-12 * refB, \
            f"theta = {t:g}: got A = {A!r}, B = {B!r}; expected about {refA!r}, {refB!r} (1 - cos(theta) cancels for tiny theta)"
    for t in [0.1, 1.0, 2.5, np.pi]:
        A, B = rodrigues_coeffs(t)
        close([A, B], [np.sin(t) / t, (1 - np.cos(t)) / t ** 2], 1e-14)


def _series(phi, terms=60):
    S = _S(phi)
    E, P = np.eye(3), np.eye(3)
    for k in range(1, terms):
        P = P @ S / k
        E = E + P
    return E


def test_expm_matches_power_series():
    rng = np.random.default_rng(303)
    for _ in range(100):
        u = rng.normal(size=3)
        u /= np.linalg.norm(u)
        phi = u * rng.uniform(0, np.pi)
        close(expm_skew(phi), _series(phi), 1e-12)


def test_expm_is_rotation_fixing_its_axis():
    rng = np.random.default_rng(304)
    for phi in rng.normal(size=(100, 3)) * 2:
        C = np.asarray(expm_skew(phi), float)
        close(C.T @ C, np.eye(3), 1e-12)
        close(np.linalg.det(C), 1.0, 1e-12)
        close(C @ phi, phi, 1e-12)


def test_expm_zero_and_tiny():
    close(expm_skew([0.0, 0.0, 0.0]), np.eye(3), 0)
    phi = np.array([3e-9, -1e-9, 2e-9])
    C = np.asarray(expm_skew(phi), float)
    assert np.all(np.isfinite(C)), "expm_skew returned NaN or inf for a tiny angle"
    close(C, np.eye(3) + _S(phi), 1e-16)


def test_expm_composition_same_axis():
    u = np.array([2.0, -1.0, 2.0]) / 3.0
    close(np.asarray(expm_skew(0.4 * u), float) @ np.asarray(expm_skew(1.1 * u), float), expm_skew(1.5 * u), 1e-12)
