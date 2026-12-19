import numpy as np


def test_decay_endpoint():
    r = rk45(lambda t, x: -x, 0.0, [1.0], 1.0, rtol=1e-8, atol=1e-12)
    close(r["t"][-1], 1.0, 0)
    close(r["x"][-1], [np.exp(-1.0)], 1e-7)
