import numpy as np

# omega = sqrt(k/m) = 100 rad/s, so omega*h = 5.
# Explicit Euler is unstable for any undamped oscillator (|1 + i omega h| > 1).
# Symplectic Euler needs omega*h < 2, RK4 roughly omega*h < 2.8: both blow up at 5.
# Backward Euler is A- and L-stable: it stays bounded for any h and damps the stiff mode.
# Cost: one 2x2 linear solve per step (closed form here). Price: strong numerical damping,
# so the contact "rings" far less than the true system; acceptable for a stiff contact we
# do not need to resolve, not for slow modes we care about.


def implicit_euler_step(x, v, dt, m, k, c):
    v_new = (v - dt * k * x / m) / (1.0 + dt * c / m + dt * dt * k / m)
    return x + dt * v_new, v_new


def choose_integrator():
    return "implicit-euler"
