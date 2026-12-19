import numpy as np

# s1 = 0.5, c1 = 0.8660, s12 = sin 90 deg = 1, c12 = 0
J_ANSWER = [[-0.4 * 0.5 - 0.3 * 1.0, -0.3 * 1.0, 0.0],
            [0.4 * np.sqrt(3) / 2 + 0.3 * 0.0, 0.3 * 0.0, 0.0],
            [0.0, 0.0, -1.0],
            [0.0, 0.0, 0.0],
            [0.0, 0.0, 0.0],
            [1.0, 1.0, 0.0]]
TWIST_ANSWER = list(np.array(J_ANSWER) @ np.array([1.0, -1.0, 0.5]))
RANK_ANSWER = 3
