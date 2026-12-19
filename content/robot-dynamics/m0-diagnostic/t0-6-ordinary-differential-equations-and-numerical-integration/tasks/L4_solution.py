import numpy as np

# Dormand–Prince 5(4) tableau
_C = np.array([0.0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1.0, 1.0])
_A = [
    [],
    [1 / 5],
    [3 / 40, 9 / 40],
    [44 / 45, -56 / 15, 32 / 9],
    [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
    [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
    [35 / 384, 0.0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
]
_B5 = np.array([35 / 384, 0.0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0.0])
_B4 = np.array([5179 / 57600, 0.0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40])


def dopri_step(f, t, x, h):
    """One Dormand–Prince step: returns (x5, err_vector) with err = x5 - x4."""
    x = np.asarray(x, dtype=float)
    k = []
    for i in range(7):
        xi = x + h * sum(a * kj for a, kj in zip(_A[i], k)) if i else x
        k.append(np.asarray(f(t + _C[i] * h, xi), dtype=float))
    K = np.array(k)
    x5 = x + h * (_B5 @ K)
    err = h * ((_B5 - _B4) @ K)
    return x5, err


def rk45(f, t0, x0, t1, rtol=1e-6, atol=1e-9, h0=None):
    t, x = float(t0), np.asarray(x0, dtype=float)
    h = h0 if h0 is not None else 1e-3 * (t1 - t0)
    ts, xs = [t], [x.copy()]
    n_acc = n_rej = n_f = 0
    while t < t1:
        h = min(h, t1 - t)
        x_new, err = dopri_step(f, t, x, h)
        n_f += 7
        scale = atol + rtol * np.maximum(np.abs(x), np.abs(x_new))
        e = float(np.sqrt(np.mean((err / scale) ** 2)))
        if e <= 1.0:
            t, x = t + h, x_new
            if t1 - t < 1e-12 * max(1.0, abs(t1)):
                t = t1
            ts.append(t)
            xs.append(x.copy())
            n_acc += 1
        else:
            n_rej += 1
        h = h * min(5.0, max(0.2, 0.9 * (e if e > 0 else 1e-10) ** (-0.2)))
    return {"t": np.array(ts), "x": np.array(xs), "n_accepted": n_acc, "n_rejected": n_rej, "n_feval": n_f}
