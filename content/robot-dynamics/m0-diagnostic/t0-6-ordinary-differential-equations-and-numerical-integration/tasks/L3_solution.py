import numpy as np


def euler_step(f, t, x, dt):
    return x + dt * np.asarray(f(t, x))


def rk4_step(f, t, x, dt):
    k1 = np.asarray(f(t, x))
    k2 = np.asarray(f(t + dt / 2, x + dt / 2 * k1))
    k3 = np.asarray(f(t + dt / 2, x + dt / 2 * k2))
    k4 = np.asarray(f(t + dt, x + dt * k3))
    return x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def integrate(step, f, x0, t_end, n):
    dt = t_end / n
    x = np.asarray(x0, dtype=float)
    for k in range(n):
        x = step(f, k * dt, x, dt)
    return x


def errors_at_T(step, f, x0, T, exact_T, dts):
    out = []
    for dt in dts:
        n = int(round(T / dt))
        out.append(np.max(np.abs(integrate(step, f, x0, T, n) - np.asarray(exact_T))))
    return np.array(out)


def convergence_order(dts, errors):
    return float(np.polyfit(np.log(np.asarray(dts, float)), np.log(np.asarray(errors, float)), 1)[0])


def max_stable_dt_euler(A):
    lams = np.linalg.eigvals(np.atleast_2d(np.asarray(A, dtype=float)))
    best = np.inf
    for lam in lams:
        if abs(lam) == 0.0:
            continue
        if lam.real >= 0.0:
            return 0.0
        # |1 + lam dt|^2 <= 1  <=>  dt <= -2 Re(lam) / |lam|^2
        best = min(best, -2.0 * lam.real / abs(lam) ** 2)
    return float(best)


def rk4_amplification(z):
    return 1 + z + z**2 / 2 + z**3 / 6 + z**4 / 24


def max_stable_dt_rk4_real(lam):
    lo, hi = 0.0, 10.0  # |R(-x)| <= 1 holds at x = 0+ and fails at x = 10
    while hi - lo > 1e-13 * hi:
        mid = 0.5 * (lo + hi)
        if abs(rk4_amplification(-mid)) <= 1.0:
            lo = mid
        else:
            hi = mid
    return lo / abs(lam)
