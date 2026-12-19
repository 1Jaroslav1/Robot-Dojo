import numpy as np

def test_endpoints():
    p, v = swing_foot((0, 0), (0.1, 0), 0.08, 0.2, 0.0)
    close(p, [0, 0], 1e-12); close(v, [0, 0], 1e-9)
    p, v = swing_foot((0, 0), (0.1, 0), 0.08, 0.2, 0.2)
    close(p, [0.1, 0], 1e-12); close(v, [0, 0], 1e-9)
