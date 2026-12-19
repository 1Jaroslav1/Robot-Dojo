import numpy as np
from math import factorial as _fac


def _row(t, k):
    r = np.zeros(8)
    for j in range(k, 8):
        r[j] = _fac(j) / _fac(j - k) * t ** (j - k)
    return r


def _Q(T):
    Q = np.zeros((8, 8))
    for i in range(4, 8):
        for j in range(4, 8):
            ci = _fac(i) / _fac(i - 4); cj = _fac(j) / _fac(j - 4)
            Q[i, j] = ci * cj * T ** (i + j - 7) / (i + j - 7)
    return Q


def _cost(C, Tn):
    return sum(float(C[i] @ _Q(Tn[i]) @ C[i]) for i in range(len(Tn)))


def _reference(w, Tn):
    """Generic QP (KKT): minimise snap with only C4 continuity imposed."""
    n = len(Tn); N = 8 * n
    H = np.zeros((N, N)); rows = []; rhs = []
    for i in range(n):
        H[8 * i:8 * i + 8, 8 * i:8 * i + 8] = _Q(Tn[i])
        for t, val in ((0.0, w[i]), (Tn[i], w[i + 1])):
            r = np.zeros(N); r[8 * i:8 * i + 8] = _row(t, 0); rows.append(r); rhs.append(val)
    for k in (1, 2, 3):
        r = np.zeros(N); r[0:8] = _row(0.0, k); rows.append(r); rhs.append(0.0)
        r = np.zeros(N); r[N - 8:] = _row(Tn[-1], k); rows.append(r); rhs.append(0.0)
    for i in range(n - 1):
        for k in range(1, 5):
            r = np.zeros(N); r[8 * i:8 * i + 8] = _row(Tn[i], k); r[8 * i + 8:8 * i + 16] = -_row(0.0, k)
            rows.append(r); rhs.append(0.0)
    A = np.array(rows); m = A.shape[0]
    K = np.block([[2 * H, A.T], [A, np.zeros((m, m))]])
    sol = np.linalg.lstsq(K, np.r_[np.zeros(N), rhs], rcond=None)[0]
    return sol[:N].reshape(n, 8)


W3 = np.array([[0, 0, 1], [1, 2, 1.5], [3, 2, 2], [4, 0, 1], [2, -1, 1.2]], float)
T3 = np.array([1.5, 1.0, 2.0, 1.2])


def test_shape_and_waypoints():
    C = np.asarray(min_snap(W3, T3), float)
    assert C.shape == (4, 8, 3), C.shape
    for i in range(4):
        close(_row(0.0, 0) @ C[i], W3[i], 1e-8)
        close(_row(T3[i], 0) @ C[i], W3[i + 1], 1e-8)


def test_rest_to_rest_and_continuity():
    C = np.asarray(min_snap(W3, T3), float)
    for k in (1, 2, 3):
        close(_row(0.0, k) @ C[0], np.zeros(3), 1e-8)
        close(_row(T3[-1], k) @ C[-1], np.zeros(3), 1e-7)
    for i in range(3):
        for k in (1, 2, 3, 4):
            close(_row(T3[i], k) @ C[i], _row(0.0, k) @ C[i + 1], 1e-6)


def test_snap_is_minimal():
    for seed in (3, 4):
        rng = np.random.default_rng(seed)
        w = rng.normal(size=5) * 2; Tn = rng.uniform(0.8, 2.0, size=4)
        C = np.asarray(min_snap(w[:, None], Tn), float)[:, :, 0]
        ref = _reference(w, Tn)
        c_l, c_r = _cost(C, Tn), _cost(ref, Tn)
        assert c_l <= c_r * (1 + 1e-6) + 1e-9, f"snap cost {c_l:.6g} > optimum {c_r:.6g}"


def test_flat_thrust():
    C = np.asarray(min_snap(W3, T3), float)
    close(feedforward_thrust(C, T3, 0.0, m=1.0), 9.81, 1e-8)
    t = 2.0; i = 1; s = t - T3[0]
    a = _row(s, 2) @ C[i]
    close(feedforward_thrust(C, T3, t, m=0.8), 0.8 * np.linalg.norm(a + [0, 0, 9.81]), 1e-8)
    ts = np.linspace(0, T3.sum(), 120)
    pos = []
    for tt in ts:
        j = min(int(np.searchsorted(np.cumsum(T3), tt, side="right")), 3)
        pos.append(_row(tt - T3[:j].sum(), 0) @ C[j])
    pos = np.array(pos)
    globals()["__viz__"] = {"t": ts.tolist(), "x": pos[:, 0].tolist(), "y": pos[:, 1].tolist(), "z": pos[:, 2].tolist()}
