import numpy as np


def test_plan_value():
    close(fk_2r([0.0, np.pi / 2]), [1.0, 1.0], 1e-12)


def test_stretched_and_folded():
    close(fk_2r([0.0, 0.0]), [2.0, 0.0], 1e-12)
    close(fk_2r([np.pi / 2, 0.0]), [0.0, 2.0], 1e-12)
    close(fk_2r([0.3, np.pi], 1.0, 1.0), [0.0, 0.0], 1e-12)


def test_link_lengths():
    close(fk_2r([np.pi / 2, -np.pi / 2], 1.0, 0.5), [0.5, 1.0], 1e-12)
    close(fk_2r([0.0, np.pi / 2], l1=0.4, l2=0.3), [0.4, 0.3], 1e-12)


def test_q2_is_relative():
    # with absolute angles this would be (cos 1 + cos 0.5, ...)
    q = [1.0, -0.5]
    close(fk_2r(q), [np.cos(1.0) + np.cos(0.5), np.sin(1.0) + np.sin(0.5)], 1e-12)


def test_random_configurations():
    rng = np.random.default_rng(131)
    for q, (l1, l2) in zip(rng.uniform(-np.pi, np.pi, (20, 2)), rng.uniform(0.2, 2.0, (20, 2))):
        p = np.asarray(fk_2r(q, l1, l2), float)
        close(p.shape, (2,), 0)
        close(p, [l1 * np.cos(q[0]) + l2 * np.cos(q[0] + q[1]), l1 * np.sin(q[0]) + l2 * np.sin(q[0] + q[1])], 1e-12)
        r = np.linalg.norm(p)
        assert abs(l1 - l2) - 1e-12 <= r <= l1 + l2 + 1e-12, "outside the 2R annulus"
