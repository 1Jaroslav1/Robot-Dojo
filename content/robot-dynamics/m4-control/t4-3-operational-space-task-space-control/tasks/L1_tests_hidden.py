import numpy as np


def test_lesson_example():
    J = np.array([[-0.4, -0.4], [0.6, 0.0]])
    M = np.array([[2.0, 0.5], [0.5, 1.0]])
    close(task_inertia(J, M), np.linalg.inv(J @ np.linalg.inv(M) @ J.T), 1e-8)


def test_redundant_random():
    rng = np.random.default_rng(43)
    for n, k in [(3, 2), (4, 3), (7, 6)]:
        A = rng.normal(size=(n, n)); M = A @ A.T + n * np.eye(n)
        J = rng.normal(size=(k, n))
        Lam = np.asarray(task_inertia(J, M), float)
        close(Lam, np.linalg.inv(J @ np.linalg.solve(M, J.T)), 1e-8)
        close(Lam, Lam.T, 1e-8)
        Jb = np.asarray(dyn_consistent_inverse(J, M), float)
        close(J @ Jb, np.eye(k), 1e-8)
        N = np.eye(n) - Jb @ J
        close(J @ np.linalg.solve(M, N.T), np.zeros((k, n)), 1e-8)   # null-space torques do not move the task


def test_point_mass_case():
    # one point mass m at the tip, square Jacobian: Lambda = m I
    J = np.array([[-0.3, -0.1], [0.5, 0.4]])
    M = 2.5 * J.T @ J
    close(task_inertia(J, M), 2.5 * np.eye(2), 1e-8)
