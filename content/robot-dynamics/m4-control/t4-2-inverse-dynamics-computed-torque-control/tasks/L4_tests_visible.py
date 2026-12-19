import numpy as np


def test_regressor_static_is_gravity_per_kg():
    # stretched along +x at rest: Y = 9.81 * [L1 + L2, L2]
    close(regressor(np.zeros(2), np.zeros(2), np.zeros(2), np.zeros(2)), [9.81, 3.924], 1e-6)
