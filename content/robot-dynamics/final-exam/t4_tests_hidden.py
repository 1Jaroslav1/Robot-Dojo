import numpy as np

_P4 = np.array([[0.35, 0.2, 0], [0.35, -0.2, 0], [-0.35, 0.2, 0], [-0.35, -0.2, 0]])
_P3 = np.array([[0.4, 0.0, 0], [-0.2, 0.3, 0], [-0.2, -0.3, 0]])


def _A(P):
    n = len(P)
    A = np.zeros((6, 3 * n))
    for i, p in enumerate(P):
        A[:3, 3 * i:3 * i + 3] = np.eye(3)
        A[3:, 3 * i:3 * i + 3] = np.array([[0, -p[2], p[1]], [p[2], 0, -p[0]], [-p[1], p[0], 0]])
    return A


def _wrench(m, com, acc=(0, 0, 0)):
    # wrench the contacts must supply to hold a point mass at com with acceleration acc
    F = m * (np.array(acc, float) + np.array([0, 0, 9.81]))
    return np.concatenate([F, np.cross(np.asarray(com, float), F)])


def _check_admissible(P, W, mu, f):
    f = np.asarray(f, float)
    assert f.shape == (len(P), 3), f"expected shape {(len(P), 3)}, got {f.shape}"
    close(_A(P) @ f.ravel(), W, 1e-4 * max(1, np.abs(W).max()))
    for fi in f:
        assert fi[2] >= -1e-6, f"negative normal force {fi[2]}"
        assert abs(fi[0]) <= mu * fi[2] + 1e-5 and abs(fi[1]) <= mu * fi[2] + 1e-5, f"force {fi} outside the friction pyramid"


def test_inactive_cones_give_min_norm_solution():
    W = _wrench(40.0, [0.05, -0.03, 0.5])
    f = contact_forces(_P4, W, 0.8)
    assert f is not None, "a feasible stance was reported infeasible"
    _check_admissible(_P4, W, 0.8, f)
    close(np.asarray(f, float).ravel(), np.linalg.pinv(_A(_P4)) @ W, 1e-4)


def test_three_contacts_with_lateral_push():
    W = _wrench(30.0, [0.0, 0.02, 0.45], acc=(1.5, -1.0, 0))
    f = contact_forces(_P3, W, 0.7)
    assert f is not None
    _check_admissible(_P3, W, 0.7, f)


def test_active_cones_are_optimal():
    # strong sideways acceleration: the unconstrained min-norm solution leaves the pyramid
    W = _wrench(40.0, [0.0, 0.0, 0.5], acc=(4.0, 0, 0))
    mu = 0.45
    ref = np.linalg.pinv(_A(_P4)) @ W
    f = contact_forces(_P4, W, mu)
    assert f is not None, "this wrench is feasible"
    f = np.asarray(f, float)
    _check_admissible(_P4, W, mu, f)
    r = ref.reshape(4, 3)
    assert np.any(np.abs(r[:, 0]) > mu * r[:, 2]), "test setup: cones must be active"
    # optimum computed offline with an independent solver: front feet sit on the cone edge
    close(np.sum(f**2), 59816.60, 0.5)
    close(f[:, 0], [18.4307, 18.4307, 61.5693, 61.5693], 1e-2)


def test_returns_none_when_too_slippery():
    W = _wrench(40.0, [0.0, 0.0, 0.5], acc=(6.0, 0, 0))  # needs mu >= 0.61
    assert contact_forces(_P4, W, 0.4) is None, "lateral force exceeds the friction limit: expected None"


def test_returns_none_when_com_outside_support():
    W = _wrench(40.0, [0.6, 0.0, 0.5])  # CoM in front of the front feet
    assert contact_forces(_P4, W, 1.0) is None, "CoM outside the support polygon: expected None"
