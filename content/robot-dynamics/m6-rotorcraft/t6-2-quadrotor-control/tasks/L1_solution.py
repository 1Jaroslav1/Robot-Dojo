import numpy as np


def hover_linearisation(m, J, g=9.81):
    A = np.zeros((6, 6))
    A[0:3, 3:6] = np.eye(3)
    A[3, 2] = g          # d(T/m sin th)/d th at hover = g
    B = np.zeros((6, 2))
    B[4, 0] = 1.0 / m
    B[5, 1] = 1.0 / J
    return A, B
