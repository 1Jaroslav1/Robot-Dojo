import numpy as np

_REF_T31L3_I = np.array([1.0, 2.0, 3.0])
_REF_T31L3_CACHE = {}


def _ref_t31l3_rhs(I, w):
    return -np.cross(w, I * w) / I


def _ref_t31l3_sim(w0):
    key = tuple(w0)
    if key not in _REF_T31L3_CACHE:
        _REF_T31L3_CACHE[key] = np.asarray(simulate_torque_free(_REF_T31L3_I, list(w0), 0.005, 1000), dtype=float)
    return _REF_T31L3_CACHE[key]


def test_rhs_random():
    rng = np.random.default_rng(41)
    for _ in range(5):
        I = rng.uniform(0.2, 3.0, 3); w = rng.normal(size=3)
        close(euler_rhs(I, w), _ref_t31l3_rhs(I, w), 1e-12)


def test_intermediate_axis_flips():
    W = _ref_t31l3_sim((0.02, 6.0, 0.02))
    assert W.shape == (1001, 3), f"shape {W.shape}"
    assert W[:, 1].min() < -5.0, f"omega_2 never reversed (min {W[:, 1].min():.3f})"


def test_major_and_minor_axes_are_stable():
    W = _ref_t31l3_sim((0.02, 0.02, 6.0))
    assert W[:, 2].min() > 5.9, "spin about the largest axis should be stable"
    W = _ref_t31l3_sim((6.0, 0.02, 0.02))
    assert W[:, 0].min() > 5.9, "spin about the smallest axis should be stable"


def test_energy_and_momentum_conserved():
    W = _ref_t31l3_sim((0.02, 6.0, 0.02))
    I = _REF_T31L3_I
    E = 0.5 * np.sum(I * W * W, axis=1)
    H = np.linalg.norm(I * W, axis=1)
    assert np.max(np.abs(E / E[0] - 1)) < 1e-4, "energy drifts: is it RK4?"
    assert np.max(np.abs(H / H[0] - 1)) < 1e-4, "|I w| drifts: is it RK4?"
