import numpy as np

_R35L2_CACHE = {}


def _r35l2_f(q, l=1.0, g=9.81):
    return -g / l * np.sin(q)


def _r35l2_run(method):
    if method not in _R35L2_CACHE:
        Q, QD = simulate(method, 1.0, 0.0, 0.01, 2000)
        Q = np.asarray(Q, float); QD = np.asarray(QD, float)
        _R35L2_CACHE[method] = 9.81 + 0.5 * QD ** 2 - 9.81 * np.cos(Q)   # energy above the lowest point
    return _R35L2_CACHE[method]


def test_single_steps_match_reference():
    q, qd, h, l = 0.8, -0.6, 0.02, 0.9
    a = _r35l2_f(q, l)
    close(step("euler", q, qd, h, l), (q + h * qd, qd + h * a), 1e-12)
    qd1 = qd + h * a
    close(step("symplectic", q, qd, h, l), (q + h * qd1, qd1), 1e-12)
    F = lambda x: np.array([x[1], _r35l2_f(x[0], l)])
    x = np.array([q, qd]); k1 = F(x); k2 = F(x + h / 2 * k1); k3 = F(x + h / 2 * k2); k4 = F(x + h * k3)
    close(step("rk4", q, qd, h, l), x + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), 1e-12)


def test_explicit_euler_gains_energy():
    E = _r35l2_run("euler")
    assert E[-1] > 1.5 * E[0], f"explicit Euler: {E[0]:.3f} -> {E[-1]:.3f}"


def test_symplectic_energy_bounded_without_trend():
    E = _r35l2_run("symplectic")
    assert np.max(np.abs(E / E[0] - 1)) < 0.03, f"max deviation {np.max(np.abs(E / E[0] - 1)):.4f}"
    first, last = E[:200].mean(), E[-200:].mean()
    assert abs(last / first - 1) < 2e-3, f"trend {last / first - 1:.2e}"


def test_rk4_tiny_slow_loss():
    E = _r35l2_run("rk4")
    d = E[-1] / E[0] - 1
    assert -1e-4 < d <= 1e-9, f"rk4 drift {d:.3e}"


def test_energy_plot():
    global __viz__
    idx = np.arange(0, 2001, 10)
    __viz__ = {"t": (idx * 0.01).tolist(),
               "explicit_euler": _r35l2_run("euler")[idx].tolist(),
               "symplectic_euler": _r35l2_run("symplectic")[idx].tolist(),
               "rk4": _r35l2_run("rk4")[idx].tolist()}
