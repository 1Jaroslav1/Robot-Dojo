import numpy as np

_P = dict(m1=2.0, m2=1.5, l1=0.6, lc1=0.3, lc2=0.25, I1=0.06, I2=0.03)


def test_shapes():
    q, dq = np.array([0.1, 0.2]), np.array([0.3, -0.4])
    assert np.shape(mass_matrix(q, _P)) == (2, 2)
    assert np.shape(coriolis_centrifugal(q, dq, _P)) == (2,)
    assert np.shape(gravity(q, _P)) == (2,)


def test_gravity_zero_when_hanging_down():
    close(gravity(np.array([-np.pi / 2, 0.0]), _P), [0, 0], 1e-9)
