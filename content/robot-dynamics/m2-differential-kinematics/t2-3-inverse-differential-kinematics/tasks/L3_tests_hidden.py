import numpy as np


def _t_ik(p):
    q2 = np.arccos(np.clip((p @ p - 2) / 2, -1, 1))
    return np.array([np.arctan2(p[1], p[0]) - np.arctan2(np.sin(q2), 1 + np.cos(q2)), q2])


def test_lambda_formula():
    eps, lm = 0.05, 0.1
    for s in [0.0, 0.01, 0.025, 0.04, 0.0499]:
        assert abs(adaptive_lambda(s, eps, lm) - lm * np.sqrt(1 - (s / eps) ** 2)) < 1e-12
    for s in [0.05, 0.3, 2.0]:
        assert adaptive_lambda(s, eps, lm) == 0.0
    # continuous at eps
    assert adaptive_lambda(eps * (1 - 1e-9), eps, lm) < 1e-4


def test_equals_pinv_when_well_conditioned():
    rng = np.random.default_rng(91)
    for m, n in [(2, 2), (3, 5), (6, 7)]:
        J = rng.normal(size=(m, n))
        if np.linalg.svd(J, compute_uv=False)[-1] < 0.1:
            J += 0.5 * np.eye(m, n)
        v = rng.normal(size=m)
        close(adaptive_dls_solve(J, v, 0.05, 0.1), np.linalg.pinv(J) @ v, 1e-9)


def test_matches_dls_inside_threshold():
    U, _ = np.linalg.qr(np.array([[1.0, 2.0], [0.5, -1.0]]))
    V, _ = np.linalg.qr(np.array([[0.3, 1.0], [1.0, 0.2]]))
    J = U @ np.diag([1.5, 0.02]) @ V.T
    v = np.array([0.3, -0.7])
    lam = 0.1 * np.sqrt(1 - (0.02 / 0.05) ** 2)
    close(adaptive_dls_solve(J, v, 0.05, 0.1), J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(2), v), 1e-9)


def test_bounded_at_exact_singularity():
    J = np.array([[0.0, 0.0], [2.0, 1.0]])
    qd = np.asarray(adaptive_dls_solve(J, [1.0, 0.0], 0.05, 0.1))
    assert np.all(np.isfinite(qd)) and np.linalg.norm(qd) <= 1.0 / (2 * 0.1) + 1e-9


def test_line_through_stretched_pose():
    ps, pe = np.array([1.2, 0.0]), np.array([2.05, 0.0])
    r = track_line_adaptive(_t_ik(ps), ps, pe, 2.0, 0.01, eps=0.1, lam_max=0.1)
    undamped = track_line_adaptive(_t_ik(ps), ps, pe, 2.0, 0.01, eps=1e-12, lam_max=0.1)
    assert r["lam"].shape == (200,)
    early = np.linalg.norm(r["x"][:100] - r["xd"][:100], axis=1)
    assert np.max(early) < 1e-3, "far from the singularity the adaptive solver must track like the pseudo-inverse"
    assert r["lam"][0] == 0.0 and np.max(r["lam"]) > 0.05, "damping must switch on near full extension"
    peak = np.max(np.linalg.norm(r["qdot"], axis=1))
    peak_undamped = np.max(np.linalg.norm(undamped["qdot"], axis=1))
    assert peak < 6.0 and peak < 0.1 * peak_undamped, f"joint rates must stay bounded: peak {peak:.2f} rad/s, undamped {peak_undamped:.2f}"


try:
    _ps, _pe = np.array([1.2, 0.0]), np.array([2.05, 0.0])
    _r = track_line_adaptive(_t_ik(_ps), _ps, _pe, 2.0, 0.01, eps=0.1, lam_max=0.1)
    __viz__ = {"t": [float(v) for v in _r["t"]], "lambda": [float(v) for v in _r["lam"]],
               "error_mm": [float(v) for v in 1000 * np.linalg.norm(_r["x"] - _r["xd"], axis=1)],
               "qdot_norm": [float(v) for v in np.linalg.norm(_r["qdot"], axis=1)]}
except Exception:
    __viz__ = {}
