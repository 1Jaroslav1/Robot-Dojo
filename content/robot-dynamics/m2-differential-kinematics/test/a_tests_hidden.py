import numpy as np

_L1, _L2 = 0.4, 0.3
_Q = np.array([np.radians(30), np.radians(60), 0.1])


def _t_pose(q):
    p = np.array([_L1 * np.cos(q[0]) + _L2 * np.cos(q[0] + q[1]), _L1 * np.sin(q[0]) + _L2 * np.sin(q[0] + q[1]), 0.5 - q[2]])
    return p, q[0] + q[1]


def _t_J():
    h = 1e-6
    J = np.zeros((6, 3))
    for i in range(3):
        e = np.zeros(3)
        e[i] = h
        pp, ap = _t_pose(_Q + e)
        pm, am = _t_pose(_Q - e)
        J[:3, i] = (pp - pm) / (2 * h)
        J[5, i] = (ap - am) / (2 * h)
    return J


def test_jacobian():
    assert J_ANSWER is not None, "set J_ANSWER"
    close(np.asarray(J_ANSWER, float), _t_J(), 1e-3)


def test_twist():
    assert TWIST_ANSWER is not None, "set TWIST_ANSWER"
    close(np.asarray(TWIST_ANSWER, float).reshape(6), _t_J() @ np.array([1.0, -1.0, 0.5]), 1e-3)


def test_rank():
    assert RANK_ANSWER is not None, "set RANK_ANSWER"
    assert int(RANK_ANSWER) == np.linalg.matrix_rank(_t_J(), tol=1e-6)
