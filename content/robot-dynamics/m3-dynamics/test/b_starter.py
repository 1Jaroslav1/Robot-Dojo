import numpy as np


def mass_matrix(links, q):
    return np.eye(len(links))  # TODO


def gravity(links, q, g=9.81):
    return np.zeros(len(links))  # TODO
