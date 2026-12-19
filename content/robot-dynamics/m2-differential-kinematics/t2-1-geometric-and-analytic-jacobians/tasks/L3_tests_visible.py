import numpy as np


def test_E_at_zero():
    close(E_zyx([0.0, 0.0, 0.0]), [[0, 0, 1], [0, 1, 0], [1, 0, 0]], 1e-12)


def test_singular_at_pitch_90():
    assert zyx_is_singular([0.3, np.pi / 2, -0.2])
    assert not zyx_is_singular([0.3, 0.2, -0.2])
