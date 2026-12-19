import numpy as np


def euler_step(f, t, x, dt):
    """One explicit Euler step."""
    raise NotImplementedError


def rk4_step(f, t, x, dt):
    """One classic RK4 step."""
    raise NotImplementedError


def integrate(step, f, x0, t_end, n):
    """Apply `step` n times with dt = t_end / n from t = 0; return the final state."""
    raise NotImplementedError


def errors_at_T(step, f, x0, T, exact_T, dts):
    """For every dt in dts (each divides T): max |integrate(...) - exact_T|. Returns an array."""
    raise NotImplementedError


def convergence_order(dts, errors):
    """Least-squares slope of log(errors) against log(dts)."""
    raise NotImplementedError


def max_stable_dt_euler(A):
    """Largest dt for which explicit Euler on x_dot = A x keeps |1 + lambda dt| <= 1 for every eigenvalue.
    A may be a scalar or a square matrix. Return 0.0 if no dt > 0 works, np.inf if every dt works."""
    raise NotImplementedError


def rk4_amplification(z):
    """RK4 amplification factor R(z) for x_dot = lambda x, z = lambda dt (z may be complex)."""
    raise NotImplementedError


def max_stable_dt_rk4_real(lam):
    """Largest dt with |R(lam dt)| <= 1 for real lam < 0, found by bisection (to 1e-12 relative)."""
    raise NotImplementedError
