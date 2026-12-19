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

_L = np.array([0.5, 0.4, 0.3]); _m = np.array([2.0, 1.5, 1.0])
_C = np.array([0.6, 0.3]); _R = 0.1


def _t43l4_circle(t, w):
    c, s = np.cos(w * t), np.sin(w * t)
    return _C + _R * np.array([c, s]), _R * w * np.array([-s, c]), -_R * w ** 2 * np.array([c, s])


def _t43l4_run(kind, w, T, dt=2e-3):
    model = _model(_L, _m)
    q = np.array([0.2, 0.9, 0.9])
    for _ in range(100):
        M, b, g, J, a, tip = _arm(q, np.zeros(3), _L, _m)
        q = q + J.T @ np.linalg.solve(J @ J.T + 1e-6 * np.eye(2), _t43l4_circle(0.0, w)[0] - tip)
    dq = np.linalg.pinv(_arm(q, np.zeros(3), _L, _m)[3]) @ _t43l4_circle(0.0, w)[1]
    ts, err = [], []
    for k in range(int(round(T / dt))):
        t = k * dt
        xd, dxd, ddxd = _t43l4_circle(t, w)
        M, b, g, J, a, tip = model["_prime"](q, dq)
        ts.append(t); err.append(np.linalg.norm(tip - xd))
        if kind == "kin":
            tau = kinematic_controller(q.copy(), dq.copy(), xd, dxd, model, 200.0, 20.0)
        else:
            tau = osc_controller(q.copy(), dq.copy(), xd, dxd, ddxd, model, 400.0, 40.0, 2.0)
        dq = dq + dt * np.linalg.solve(M, np.asarray(tau, float) - b - g)
        q = q + dt * dq
    return np.array(ts), np.array(err)


def test_kinematic_tracks_a_slow_circle():
    t, e = _t43l4_run("kin", 2 * np.pi / 4.0, 2.0)
    emax = float(e[t >= 1.0].max())
    assert emax < 0.01, f"slow circle: kinematic controller error {1000 * emax:.1f} mm (need < 10 mm)"


def test_osc_wins_on_a_fast_circle():
    global __viz__
    t, ek = _t43l4_run("kin", 2 * np.pi / 1.0, 1.5)
    _, eo = _t43l4_run("osc", 2 * np.pi / 1.0, 1.5)
    __viz__ = {"t": t[::5].tolist(), "kinematic_error_mm": (1000 * ek[::5]).tolist(), "osc_error_mm": (1000 * eo[::5]).tolist()}
    rk = float(np.sqrt(np.mean(ek[t >= 0.5] ** 2))); ro = float(np.sqrt(np.mean(eo[t >= 0.5] ** 2)))
    assert ro < 5e-3, f"OSC error on the fast circle {1000 * ro:.2f} mm (need < 5 mm)"
    assert rk > 3 * ro, f"expected the dynamics-aware OSC to beat the kinematic loop clearly: {1000 * rk:.2f} vs {1000 * ro:.2f} mm"
