import numpy as np


def _f(s, u, m, J, g):
    x, z, th, xd, zd, thd = s
    T = m * g + u[0]
    return np.array([xd, zd, thd, T / m * np.sin(th), T / m * np.cos(th) - g, u[1] / J])


def _num_jac(m, J, g):
    h = 1e-6
    A = np.zeros((6, 6)); B = np.zeros((6, 2))
    for i in range(6):
        e = np.zeros(6); e[i] = h
        A[:, i] = (_f(e, np.zeros(2), m, J, g) - _f(-e, np.zeros(2), m, J, g)) / (2 * h)
    for i in range(2):
        e = np.zeros(2); e[i] = h
        B[:, i] = (_f(np.zeros(6), e, m, J, g) - _f(np.zeros(6), -e, m, J, g)) / (2 * h)
    return A, B


def test_matches_numerical_jacobian():
    for m, J, g in [(1.0, 0.01, 9.81), (2.5, 0.03, 9.81), (0.7, 0.005, 3.71)]:
        A, B = hover_linearisation(m, J, g)
        An, Bn = _num_jac(m, J, g)
        close(A, An, 1e-6)
        close(B, Bn, 1e-6)


def test_pitch_gives_g_theta_for_any_mass():
    for m in [0.5, 1.0, 4.0]:
        A, _ = hover_linearisation(m, 0.02)
        close(A[3, 2], 9.81, 1e-12)
        th = 0.05
        lin = A[3] @ np.array([0, 0, th, 0, 0, 0])
        nonlin = _f(np.array([0, 0, th, 0, 0, 0]), np.zeros(2), m, 0.02, 9.81)[3]
        assert abs(lin - nonlin) / nonlin < 1e-3, (lin, nonlin)


def test_eigenvalues_zero():
    A, _ = hover_linearisation(1.0, 0.01)
    # nilpotent (A^4 = 0) <=> every eigenvalue is zero; avoids ill-conditioned eigvals of a Jordan block
    close(np.linalg.matrix_power(np.asarray(A, float), 4), np.zeros((6, 6)), 1e-9)
