import numpy as np


def transition_matrix(k_env, Kf, m, D, dt):
    """1-DoF force control against a spring wall, sampled at dt, with the force
    sensor one sample late. State s_k = [x_k, v_k, x_{k-1}] (x = penetration):
        u_k     = F_d + Kf (F_d - k_env x_{k-1}) - D v_k
        v_{k+1} = v_k + dt / m (u_k - k_env x_k)
        x_{k+1} = x_k + dt v_{k+1}
    Return the 3x3 matrix A with s_{k+1} = A s_k + const."""
    # TODO
    return np.eye(3)


def stability_limit(Kf, m, D, dt):
    """Largest k_env [N/m] for which the loop is stable (spectral radius of A < 1).
    Search k_env in [1, 1e9] (bisection on log k_env is a good idea)."""
    # TODO
    return 0.0
