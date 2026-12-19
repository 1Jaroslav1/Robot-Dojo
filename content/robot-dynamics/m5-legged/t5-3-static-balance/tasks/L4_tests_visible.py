import numpy as np
FEET = np.array([[0.3, 0.15, 0], [0.3, -0.15, 0], [-0.3, 0.15, 0], [-0.3, -0.15, 0]])
COM = np.array([0.0, 0.0, 0.4])

def test_flat_ground():
    assert can_stand(0.0, 0.6, FEET, COM, 10.0)
