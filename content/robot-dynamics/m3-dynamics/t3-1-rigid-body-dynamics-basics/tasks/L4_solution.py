import numpy as np

# Why explicit Euler gains energy here:
# w+ = w + h f with f = I^-1(-w x Iw). Then
# E(w+) = E(w) + h w^T I f + h^2/2 f^T I f, and w^T I f = -w.(w x Iw) = 0,
# so E(w+) - E(w) = h^2/2 f^T I f >= 0 every step: a one-way, O(h) drift over a fixed time.
# The same argument with (Iw)^T I f = -(Iw).(w x Iw) = 0 shows |Iw| grows too.
# RK4 has local error O(h^5): the drift is tiny and has no fixed sign.


def _f(I, w):
    return -np.cross(w, I * w) / I


def energy(I_diag, w):
    I = np.asarray(I_diag, float); w = np.asarray(w, float)
    return 0.5 * float(np.sum(I * w * w))


def momentum_norm(I_diag, w):
    I = np.asarray(I_diag, float); w = np.asarray(w, float)
    return float(np.linalg.norm(I * w))


def step_euler(I_diag, w, dt):
    I = np.asarray(I_diag, float); w = np.asarray(w, float)
    return w + dt * _f(I, w)


def step_rk4(I_diag, w, dt):
    I = np.asarray(I_diag, float); w = np.asarray(w, float)
    k1 = _f(I, w); k2 = _f(I, w + dt / 2 * k1); k3 = _f(I, w + dt / 2 * k2); k4 = _f(I, w + dt * k3)
    return w + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def drift(I_diag, w0, dt, n_steps, method):
    step = {"euler": step_euler, "rk4": step_rk4}[method]
    w = np.asarray(w0, float)
    E0, H0 = energy(I_diag, w), momentum_norm(I_diag, w)
    for _ in range(n_steps):
        w = step(I_diag, w, dt)
    return {"energy": energy(I_diag, w) / E0 - 1.0, "momentum": momentum_norm(I_diag, w) / H0 - 1.0}
