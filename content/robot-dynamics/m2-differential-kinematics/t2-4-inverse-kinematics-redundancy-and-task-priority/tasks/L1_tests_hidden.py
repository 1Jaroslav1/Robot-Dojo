import numpy as np


def _t_fk(q, l1, l2):
    return np.array([l1 * np.cos(q[0]) + l2 * np.cos(q[0] + q[1]), l1 * np.sin(q[0]) + l2 * np.sin(q[0] + q[1])])


def test_random_reachable_targets():
    rng = np.random.default_rng(111)
    for _ in range(30):
        l1, l2 = rng.uniform(0.3, 1.5, 2)
        q = rng.uniform(-np.pi, np.pi, 2)
        p = _t_fk(q, l1, l2)
        s = ik_2r(p, l1, l2)
        assert len(s) == 2, "a reachable target has two solutions"
        assert s[0][1] >= -1e-12 and s[1][1] <= 1e-12, "order: q2 >= 0 first, q2 <= 0 second"
        for sol in s:
            close(_t_fk(sol, l1, l2), p, 1e-9)
            assert all(-np.pi - 1e-12 < a <= np.pi + 1e-12 for a in sol)
        d = [np.linalg.norm((np.asarray(sol) - q + np.pi) % (2 * np.pi) - np.pi) for sol in s]
        assert min(d) < 1e-7, "one solution must be the configuration that generated the target"


def test_unreachable():
    assert ik_2r((2.5, 0.0), 1.0, 1.0) == []
    assert ik_2r((0.1, 0.0), 1.0, 0.5) == []


def test_boundary_points():
    s = ik_2r((0.0, 2.0), 1.0, 1.0)
    assert len(s) == 2
    close(s[0], [np.pi / 2, 0.0], 1e-6)
    close(s[1], [np.pi / 2, 0.0], 1e-6)
    s = ik_2r((0.5, 0.0), 1.0, 0.5)
    assert len(s) == 2
    for sol in s:
        close(_t_fk(sol, 1.0, 0.5), [0.5, 0.0], 1e-6)
        assert abs(abs(sol[1]) - np.pi) < 1e-6
