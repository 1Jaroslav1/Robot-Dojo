import numpy as np


def skew(a):
    a = np.asarray(a, float)
    return np.array([[0.0, -a[2], a[1]], [a[2], 0.0, -a[0]], [-a[1], a[0], 0.0]])


def skew_sq(a):
    a = np.asarray(a, float)
    return np.outer(a, a) - (a @ a) * np.eye(3)


def skew_power(a, n):
    n = int(n)
    if n < 0:
        raise ValueError("n must be >= 0")
    a = np.asarray(a, float)
    if n == 0:
        return np.eye(3)
    s = -(a @ a)
    k, r = divmod(n - 1, 2)
    # n = 1 + 2k + r: [a]^(1+2k) = s^k [a], [a]^(2+2k) = s^k [a]^2
    return s ** k * (skew(a) if r == 0 else skew_sq(a))


def rodrigues_coeffs(theta):
    t = float(theta)
    if t < 1e-4:
        t2 = t * t
        return 1.0 - t2 / 6.0 + t2 * t2 / 120.0, 0.5 - t2 / 24.0 + t2 * t2 / 720.0
    return np.sin(t) / t, 2.0 * np.sin(0.5 * t) ** 2 / (t * t)


def expm_skew(phi):
    phi = np.asarray(phi, float)
    A, B = rodrigues_coeffs(np.linalg.norm(phi))
    return np.eye(3) + A * skew(phi) + B * skew_sq(phi)
