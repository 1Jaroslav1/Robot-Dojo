import numpy as np


def _ref_t31l2_rot(axis, ang):
    a = np.asarray(axis, float) / np.linalg.norm(axis)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K


def _ref_t31l2_inertia(rng):
    R = _ref_t31l2_rot(rng.normal(size=3), rng.uniform(0, np.pi))
    return R @ np.diag(rng.uniform(0.1, 2.0, size=3)) @ R.T


def test_rotation_about_z_by_90deg_swaps_axes():
    C = _ref_t31l2_rot([0, 0, 1], np.pi / 2)
    close(rotate_inertia(C, np.diag([1.0, 2.0, 3.0])), np.diag([2.0, 1.0, 3.0]), 1e-12)


def test_rotation_random():
    rng = np.random.default_rng(31)
    for _ in range(5):
        I = _ref_t31l2_inertia(rng)
        C = _ref_t31l2_rot(rng.normal(size=3), rng.uniform(-3, 3))
        IA = np.asarray(rotate_inertia(C, I), dtype=float)
        close(IA, C @ I @ C.T, 1e-12)
        close(IA, IA.T, 1e-12)
        close(np.trace(IA), np.trace(I), 1e-12)   # trace is invariant


def test_shift_random():
    rng = np.random.default_rng(32)
    for _ in range(5):
        I = _ref_t31l2_inertia(rng)
        m = rng.uniform(0.2, 5)
        r = rng.normal(size=3)
        ref = I + m * (r @ r * np.eye(3) - np.outer(r, r))
        close(shift_inertia(I, m, r), ref, 1e-12)


def test_shift_is_sign_independent():
    I = np.diag([0.1, 0.2, 0.3]); r = np.array([0.3, -0.2, 0.5])
    close(shift_inertia(I, 1.5, r), shift_inertia(I, 1.5, -r), 1e-12)


def test_rotate_then_shift():
    rng = np.random.default_rng(33)
    for _ in range(4):
        I = _ref_t31l2_inertia(rng); m = rng.uniform(0.2, 5)
        C = _ref_t31l2_rot(rng.normal(size=3), rng.uniform(-3, 3)); r = rng.normal(size=3)
        IA = C @ I @ C.T
        ref = IA + m * (r @ r * np.eye(3) - np.outer(r, r))
        close(inertia_about_point(I, m, C, r), ref, 1e-12)
