import numpy as np

_RTC_IMPLICIT = {"implicit-euler", "backward-euler", "implicit euler", "backward euler", "bdf", "bdf2",
                 "trapezoidal", "implicit-midpoint", "radau", "radau-iia"}


def test_matches_backward_euler():
    x, v, h, m, k, c = 0.3, -1.2, 0.05, 1.0, 1e4, 2.0
    A = np.array([[1.0, -h], [h * k / m, 1.0 + h * c / m]])
    ref = np.linalg.solve(A, [x, v])
    close(implicit_euler_step(x, v, h, m, k, c), ref, 1e-10)


def test_stable_at_large_step():
    x, v = 1.0, 0.0
    for _ in range(200):
        x, v = implicit_euler_step(x, v, 0.05, 1.0, 1e4, 2.0)
        assert abs(x) <= 1.0 + 1e-12, "the state must not grow"
    assert abs(x) < 0.1, f"the oscillation should decay, x = {x:.3g}"


def test_choice_is_an_implicit_method():
    name = str(choose_integrator()).strip().lower()
    assert name in _RTC_IMPLICIT, f"'{name}' is not stable for omega*h = 5"
