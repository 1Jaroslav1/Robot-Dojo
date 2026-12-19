import numpy as np

# ---- test plant: planar arm, point mass m[i] at the tip of link i, gravity -y, g = 9.81 ----
# M(q) q'' + b(q, q') + g(q) = tau + J^T F_ext   (DECISIONS.md P7, P8)
import math
import numpy as np

_G0 = 9.81


def _arm(q, dq, L, m):
    """Return M, b, g, J_tip (2xn), Jdot_dq_tip (2,), tip (2,)."""
    n = len(L)
    th = np.cumsum(q); w2 = np.cumsum(dq) ** 2
    c = np.cos(th); s = np.sin(th)
    lc = L * c; ls = L * s
    S = np.triu(np.ones((n, n)))                     # S[j, a] = 1 for a >= j
    mt = np.cumsum(m[::-1])[::-1]                     # mass carried by link a and beyond
    mu = mt[np.maximum.outer(np.arange(n), np.arange(n))]
    ll = np.outer(L, L)
    dth = th[None, :] - th[:, None]                   # theta_c - theta_a
    M = S @ (mu * ll * np.cos(dth)) @ S.T
    b = -S @ ((mu * ll * np.sin(dth)) @ w2)
    g = _G0 * (S @ (mt * lc))
    J = np.vstack((-(S @ ls), S @ lc))
    a = -np.array([lc @ w2, ls @ w2])
    tip = np.array([lc.sum(), ls.sum()])
    return M, b, g, J, a, tip


def _model(L, m, pose=False):
    """Model dict handed to the learner's controller. Keys: n, M(q), b(q, dq), g(q),
    J(q), Jdot_dq(q, dq), fk(q). Position task: fk -> (x, y), J is 2xn.
    pose=True: fk -> (x, y, phi) with phi = q1 + ... + qn, J is 3xn."""
    L = np.asarray(L, float); m = np.asarray(m, float); n = len(L)
    cache = {"k": None, "v": None}

    def get(q, dq=None):
        q = np.asarray(q, float)
        kq = q.tobytes()
        k = cache["k"]
        if k is not None and k[0] == kq and (dq is None or k[1] == np.asarray(dq, float).tobytes()):
            return cache["v"]
        d = np.zeros(n) if dq is None else np.asarray(dq, float)
        M, b, g, J, a, tip = _arm(q, d, L, m)
        if pose:
            J = np.vstack((J, np.ones(n))); a = np.append(a, 0.0); tip = np.append(tip, q.sum())
        cache["k"] = (kq, d.tobytes()); cache["v"] = (M, b, g, J, a, tip)
        return cache["v"]

    return {
        "n": n,
        "M": lambda q: get(q)[0].copy(),
        "b": lambda q, dq: get(q, dq)[1].copy(),
        "g": lambda q: get(q)[2].copy(),
        "J": lambda q: get(q)[3].copy(),
        "Jdot_dq": lambda q, dq: get(q, dq)[4].copy(),
        "fk": lambda q: get(q)[5].copy(),
        "_prime": get,
    }
# ---- end of test plant ----

_L = np.array([0.5, 0.45, 0.3]); _m_arm = np.array([2.0, 1.5, 0.0]); _PAY = 1.0
_ALPHA = np.deg2rad(15.0)
_TH = np.array([np.cos(_ALPHA), np.sin(_ALPHA)]); _NH = np.array([-np.sin(_ALPHA), np.cos(_ALPHA)])
_P0 = np.array([0.7, -0.15]); _KE = 5000.0; _CE = 30.0; _MU = 0.1
_DT = 2e-3; _T = 3.0; _T_SWITCH = 1.5
_QPOST = np.array([-1.394, 1.611, 0.741])   # another arm shape with the tool at p0


def _p4_task():
    w = np.pi
    return {"p0": _P0.copy(), "t_hat": _TH.copy(), "n_hat": _NH.copy(),
            "s_d": lambda t: 0.12 * np.sin(w * t), "ds_d": lambda t: 0.12 * w * np.cos(w * t),
            "dds_d": lambda t: -0.12 * w * w * np.sin(w * t), "F_d": 10.0, "q_posture": _QPOST.copy(), "dt": _DT}


def _p4_masses(payload):
    m = _m_arm.copy(); m[2] += 1.0 + payload       # 1 kg tool at the tip + payload
    return m


def _p4_run(payload_after):
    task = _p4_task()
    model = _model(_L, _p4_masses(_PAY))
    q = np.array([-0.4, 1.3, 0.7])
    x0 = _P0 + 0.005 * _NH                         # start 5 mm above the table
    for _ in range(100):
        M, b, g, J, a, tip = _arm(q, np.zeros(3), _L, _p4_masses(_PAY))
        q = q + J.T @ np.linalg.solve(J @ J.T + 1e-9 * np.eye(2), x0 - tip)
    J = _arm(q, np.zeros(3), _L, _p4_masses(_PAY))[3]
    dq = np.linalg.pinv(J) @ (task["ds_d"](0.0) * _TH)
    if "reset" in globals() and callable(globals()["reset"]):
        reset()
    ts, Fs, es, qs = [], [], [], []
    for k in range(int(round(_T / _DT))):
        t = k * _DT
        mt = _p4_masses(_PAY if t < _T_SWITCH else payload_after)
        M, b, g, J, a, tip = _arm(q, dq, _L, mt)
        model["_prime"](q, dq)
        v = J @ dq
        pen = -(tip - _P0) @ _NH
        Fn = max(0.0, _KE * pen - _CE * (v @ _NH)) if pen > 0 else 0.0
        vt = v @ _TH
        F_env = Fn * _NH - _MU * Fn * np.tanh(vt / 0.01) * _TH
        ts.append(t); Fs.append(Fn); es.append((tip - _P0) @ _TH - task["s_d"](t)); qs.append(q.copy())
        tau = np.asarray(wiping_controller(q.copy(), dq.copy(), t, Fn, model, task), float)
        dq = dq + _DT * np.linalg.solve(M, tau + J.T @ F_env - b - g)
        q = q + _DT * dq
        if not np.all(np.isfinite(q)):
            raise AssertionError(f"simulation blew up at t = {t:.3f} s")
    return np.array(ts), np.array(Fs), np.array(es), np.array(qs)


_P4_RUNS = {}


def _p4_get(p):
    if p not in _P4_RUNS:
        _P4_RUNS[p] = _p4_run(p)
    return _P4_RUNS[p]


def _p4_check(p):
    t, F, e, qs = _p4_get(p)
    frac = float(np.mean(np.abs(F - 10.0) <= 2.0))
    frac_after = float(np.mean(np.abs(F[t >= _T_SWITCH] - 10.0) <= 2.0))
    assert frac >= 0.9, f"payload {p} kg: force within 10 +- 2 N only {100 * frac:.1f}% of the time (need 90%)"
    assert frac_after >= 0.9, f"payload {p} kg: after the payload change only {100 * frac_after:.1f}% in band"
    emax = float(np.max(np.abs(e[t >= 0.5])))
    assert emax < 5e-3, f"payload {p} kg: path error {1000 * emax:.2f} mm after 0.5 s (need < 5 mm)"
    # at t = 3 s the tool is back at p0, so the arm can sit in the posture shape
    d0 = float(np.linalg.norm(qs[0] - _QPOST)); d1 = float(np.linalg.norm(qs[-1] - _QPOST))
    assert d1 < 0.3 * d0, f"payload {p} kg: posture distance {d0:.3f} -> {d1:.3f} rad: null-space posture task missing?"


def test_payload_plus_30_percent():
    global __viz__
    _p4_check(1.3)
    t, F, e, _ = _p4_get(1.3)
    __viz__ = {"t": t[::5].tolist(), "force_N_plus30": F[::5].tolist(), "path_error_mm_plus30": (1000 * e[::5]).tolist()}


def test_payload_minus_30_percent():
    global __viz__
    _p4_check(0.7)
    t, F, e, _ = _p4_get(0.7)
    __viz__ = dict(globals().get("__viz__") or {"t": t[::5].tolist()},
                   force_N_minus30=F[::5].tolist(), path_error_mm_minus30=(1000 * e[::5]).tolist())
