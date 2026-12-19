import numpy as np

_LEN = np.array([0.5, 0.4, 0.3])


def _t_fk(q):
    phi = np.cumsum(q)
    return np.array([np.sum(_LEN * np.cos(phi)), np.sum(_LEN * np.sin(phi))])


_DT = 0.005


def _t_sim(q0, ref, t_end):
    q = np.array(q0, float)
    errs, rates = [], []
    for k in range(int(round(t_end / _DT))):
        p_d, v_d = ref(k * _DT)
        errs.append(float(np.linalg.norm(p_d - _t_fk(q))))
        qd = np.asarray(dls_controller(q, p_d, v_d, 0.05, 10.0), float)
        assert qd.shape == (3,) and np.all(np.isfinite(qd)), "controller returned a bad qdot"
        rates.append(float(np.max(np.abs(qd))))
        q = q + _DT * qd
    return errs, rates


def test_dls_formula():
    rng = np.random.default_rng(161)
    for m, n in [(2, 3), (3, 3), (6, 7)]:
        J, v = rng.normal(size=(m, n)), rng.normal(size=m)
        for lam in [0.0, 0.05, 0.5]:
            ref = J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(m), v)
            close(dls(J, v, lam), ref, 1e-9)
    Js = np.array([[0.0, 0.0, 0.0], [1.2, 0.7, 0.3]])
    out = np.asarray(dls(Js, [1.0, 0.0], 0.1))
    assert np.all(np.isfinite(out)) and np.linalg.norm(out) <= 1 / (2 * 0.1) + 1e-9


_Q0 = np.array([0.2, 0.9, 0.8])
_C = _t_fk(_Q0) - np.array([0.12, 0.0])


def _t_circle(t):
    w = 2 * np.pi / 3.0
    return _C + 0.12 * np.array([np.cos(w * t), np.sin(w * t)]), 0.12 * w * np.array([-np.sin(w * t), np.cos(w * t)])


def test_circle_tracking():
    errs, rates = _t_sim(_Q0, _t_circle, 3.0)
    assert max(errs) < 2e-3, f"max error {max(errs) * 1000:.2f} mm (must be < 2 mm)"


_QS = np.array([0.0, 0.5, 0.5])
_PS = _t_fk(_QS)
_PE = np.array([1.25, 0.0])


def _t_line(t):
    # out to (1.25, 0), beyond the 1.2 m reach, in 2 s, then back to the start in 2 s
    if t < 2.0:
        s, sd = t / 2.0, 0.5
    else:
        s, sd = max(0.0, 2.0 - t / 2.0), -0.5
    return _PS + s * (_PE - _PS), sd * (_PE - _PS) if t < 4.0 else np.zeros(2)


def test_line_through_singularity():
    errs, rates = _t_sim(_QS, _t_line, 5.0)
    assert max(rates) < 6.0, f"joint rate reached {max(rates):.2f} rad/s near the singularity"
    assert errs[-1] < 2e-3, f"error after returning inside the workspace {errs[-1] * 1000:.2f} mm"
