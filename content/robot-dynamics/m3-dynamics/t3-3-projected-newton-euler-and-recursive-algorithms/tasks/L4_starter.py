import time
import numpy as np


def aba_planar(links, q, qd, tau, g=9.81):
    # TODO: three passes
    return np.zeros(len(links))


def forward_dynamics_crba(links, q, qd, tau, g=9.81):
    # TODO: build M and b + g, then solve
    return np.zeros(len(links))


def benchmark(n_list, repeats=3):
    # TODO: time aba_planar and forward_dynamics_crba for each n
    return {}
