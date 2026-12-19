import numpy as np

_REF_T31L4_I = np.array([1.0, 2.0, 3.0])
_REF_T31L4_W0 = np.array([0.3, 1.0, 0.5])


def _ref_t31l4_f(w):
    return -np.cross(w, _REF_T31L4_I * w) / _REF_T31L4_I


def test_energy_and_momentum_functions():
    rng = np.random.default_rng(51)
    for _ in range(4):
        w = rng.normal(size=3)
        close(energy(_REF_T31L4_I, w), 0.5 * np.sum(_REF_T31L4_I * w * w), 1e-12)
        close(momentum_norm(_REF_T31L4_I, w), np.linalg.norm(_REF_T31L4_I * w), 1e-12)


def test_single_steps():
    w = np.array([0.4, -1.1, 0.7]); h = 0.02
    close(step_euler(_REF_T31L4_I, w, h), w + h * _ref_t31l4_f(w), 1e-12)
    k1 = _ref_t31l4_f(w); k2 = _ref_t31l4_f(w + h / 2 * k1); k3 = _ref_t31l4_f(w + h / 2 * k2); k4 = _ref_t31l4_f(w + h * k3)
    close(step_rk4(_REF_T31L4_I, w, h), w + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), 1e-12)


def test_explicit_euler_gains_energy_and_momentum():
    d = drift(_REF_T31L4_I, _REF_T31L4_W0, 0.01, 200, "euler")
    assert d["energy"] > 1e-4, f"explicit Euler should gain energy, got {d['energy']:.3g}"
    assert d["momentum"] > 1e-4, f"explicit Euler should gain momentum, got {d['momentum']:.3g}"


def test_euler_drift_is_first_order():
    d1 = drift(_REF_T31L4_I, _REF_T31L4_W0, 0.01, 200, "euler")["energy"]
    d2 = drift(_REF_T31L4_I, _REF_T31L4_W0, 0.005, 400, "euler")["energy"]
    ratio = d1 / d2
    assert 1.7 < ratio < 2.3, f"halving dt should halve the drift, ratio {ratio:.3f}"


def test_rk4_drift_tiny():
    d = drift(_REF_T31L4_I, _REF_T31L4_W0, 0.005, 400, "rk4")
    assert abs(d["energy"]) < 1e-6 and abs(d["momentum"]) < 1e-6, str(d)
