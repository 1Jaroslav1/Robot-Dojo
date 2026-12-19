import numpy as np


def pairwise_distances(P, Q=None):
    """(N, d), (M, d) -> (N, M) Euclidean distances, by broadcasting, no loops."""
    raise NotImplementedError


def pairwise_loop(P):
    """(N, d) -> (N, N) distances with two Python loops (reference)."""
    raise NotImplementedError


def nearest_neighbour(P):
    """(N, d) -> (N,) index of each point's nearest other point, no loops."""
    raise NotImplementedError
