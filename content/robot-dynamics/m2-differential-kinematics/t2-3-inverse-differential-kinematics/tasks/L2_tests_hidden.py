import numpy as np


def _t_ik(p):
    r2 = p[0] ** 2 + p[1] ** 2
    q2 = np.arccos(np.clip((r2 - 2) / 2, -1, 1))
    q1 = np.arctan2(p[1], p[0]) - np.arctan2(np.sin(q2), 1 + np.cos(q2))
    return np.array([q1, q2])


def _t_fk(q):
    return np.array([np.cos(q[0]) + np.cos(q[0] + q[1]), np.sin(q[0]) + np.sin(q[0] + q[1])])


def test_pinv_formula():
    rng = np.random.default_rng(81)
    for m, n in [(2, 2), (2, 3), (6, 7), (3, 2)]:
        J = rng.normal(size=(m, n))
        v = rng.normal(size=m)
        close(pinv_solve(J, v), np.linalg.pinv(J) @ v, 1e-9)


def test_dls_formula_and_limits():
    rng = np.random.default_rng(82)
    for m, n in [(2, 2), (2, 3), (6, 7)]:
        J = rng.normal(size=(m, n))
        v = rng.normal(size=m)
        lam = 0.3
        ref = J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(m), v)
        close(dls_solve(J, v, lam), ref, 1e-9)
        close(dls_solve(J, v, 1e-9), np.linalg.pinv(J) @ v, 1e-6)


def test_dls_bounded_at_singularity():
    J = np.array([[0.0, 0.0], [2.0, 1.0]])  # stretched 2R arm, rank 1
    v = np.array([1.0, 0.0])                 # the lost (radial) direction
    for lam in [0.01, 0.1, 0.5]:
        qd = np.asarray(dls_solve(J, v, lam))
        assert np.all(np.isfinite(qd)) and np.linalg.norm(qd) <= np.linalg.norm(v) / (2 * lam) + 1e-9


def test_tracking_accuracy_on_well_conditioned_line():
    ps, pe = np.array([1.2, 0.3]), np.array([0.6, 1.0])
    for method, lam in [("pinv", 0.0), ("dls", 0.01)]:
        r = track_line_2r(_t_ik(ps), ps, pe, 2.0, 0.01, method, lam)
        assert r["q"].shape == (200, 2) and r["qdot"].shape == (200, 2)
        close(r["xd"][0], ps, 1e-12)
        close(r["t"][-1], 1.99, 1e-9)
        err = np.max(np.linalg.norm(r["x"] - r["xd"], axis=1))
        assert err < 1e-3, f"{method}: max tracking error {err * 1000:.2f} mm (must be < 1 mm)"
        close(r["x"], np.array([_t_fk(q) for q in r["q"]]), 1e-9)


def test_dls_tames_joint_rates_near_singularity():
    ps, pe = np.array([1.2, 0.0]), np.array([2.05, 0.0])
    a = track_line_2r(_t_ik(ps), ps, pe, 2.0, 0.01, "pinv")
    b = track_line_2r(_t_ik(ps), ps, pe, 2.0, 0.01, "dls", lam=0.1)
    pa = np.max(np.linalg.norm(a["qdot"], axis=1))
    pb = np.max(np.linalg.norm(b["qdot"], axis=1))
    # the line leaves the workspace at x = 2: the arm must stretch through the singularity
    assert np.isfinite(pb) and pb < 0.1 * pa, f"DLS peak |qdot| {pb:.2f} should be far below pinv {pa:.2f}"
    assert pb < 4.0, f"DLS peak |qdot| {pb:.2f} rad/s (expected below 4 with lam = 0.1)"


try:
    _ps, _pe = np.array([1.2, 0.0]), np.array([2.05, 0.0])
    _a = track_line_2r(_t_ik(_ps), _ps, _pe, 2.0, 0.01, "pinv")
    _b = track_line_2r(_t_ik(_ps), _ps, _pe, 2.0, 0.01, "dls", lam=0.1)
    __viz__ = {"t": [float(v) for v in _a["t"]],
               "qdot_norm_pinv": [float(v) for v in np.linalg.norm(_a["qdot"], axis=1)],
               "qdot_norm_dls": [float(v) for v in np.linalg.norm(_b["qdot"], axis=1)],
               "error_dls_mm": [float(v) for v in 1000 * np.linalg.norm(_b["x"] - _b["xd"], axis=1)]}
except Exception:
    __viz__ = {}
