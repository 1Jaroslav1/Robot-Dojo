import numpy as np

P = {"m": 1.0, "g": 9.81, "J": np.diag([0.01, 0.01, 0.02]), "L": 0.2, "c": 0.02}


def test_hover_stays_still():
    s = np.zeros(13); s[6] = 1.0
    for _ in range(100):
        s = step(s, [2.4525] * 4, P, 0.01)
    close(s[:6], np.zeros(6), 1e-9)
