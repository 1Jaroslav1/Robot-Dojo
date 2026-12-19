import numpy as np


def _t45l2_ref(J1, b1, J2, b2):
    # task 2 solved in a null-space basis of task 1
    P = np.linalg.pinv(J1); x1 = P @ b1
    U, S, Vt = np.linalg.svd(J1)
    r = int(np.sum(S > 1e-10)); Z = Vt[r:].T
    z = np.linalg.pinv(J2 @ Z) @ (b2 - J2 @ x1)
    return x1 + Z @ z


def test_lesson_example():
    J1 = np.array([[1.0, 0.0, 0.0]]); J2 = np.array([[1.0, 1.0, 0.0], [0.0, 0.0, 1.0]])
    close(nullspace_two_tasks(J1, np.array([1.0]), J2, np.array([3.0, -1.0])), [1.0, 2.0, -1.0], 1e-9)


def test_priority_respected_on_conflicting_tasks():
    rng = np.random.default_rng(52)
    for _ in range(5):
        J1 = rng.normal(size=(2, 4)); J2 = rng.normal(size=(3, 4))
        b1 = rng.normal(size=2); b2 = rng.normal(size=3)
        x = np.asarray(nullspace_two_tasks(J1, b1, J2, b2), float)
        close(J1 @ x, b1, 1e-8)                               # task 1 exact
        close(x, _t45l2_ref(J1, b1, J2, b2), 1e-8)            # task 2 best inside the null space


def test_torques():
    M = np.array([[2.0, 0.3], [0.3, 1.0]]); h = np.array([5.0, 1.0])
    close(torques(M, h, [1.0, -2.0]), [2.0 - 0.6 + 5.0, 0.3 - 2.0 + 1.0], 1e-12)
