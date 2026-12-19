import numpy as np
CASES = [((0.0, 0.0), (0.12, 0.0), 0.08, 0.2), ((0.3, 0.02), (0.15, -0.03), 0.05, 0.3), ((-0.1, 0.0), (0.2, 0.1), 0.1, 0.25)]

def test_ends_and_rest():
    for p0, p1, h, T in CASES:
        for t, p_ref in ((0.0, p0), (T, p1), (-0.1, p0), (T + 0.1, p1)):
            p, v = swing_foot(p0, p1, h, T, t)
            close(p, p_ref, 1e-12); close(v, [0, 0], 1e-9)

def test_apex():
    for p0, p1, h, T in CASES:
        p, _ = swing_foot(p0, p1, h, T, T / 2)
        close(p[1], 0.5 * (p0[1] + p1[1]) + h, 1e-9)

def test_clearance_and_monotone():
    for p0, p1, h, T in CASES:
        ts = np.linspace(0, T, 101)
        P = np.array([swing_foot(p0, p1, h, T, t)[0] for t in ts])
        assert P[:, 1].min() >= min(p0[1], p1[1]) - 1e-9, "the foot dips below the ground"
        dx = np.diff(P[:, 0]) * np.sign(p1[0] - p0[0])
        assert dx.min() >= -1e-12, "x moves backwards"

def test_velocity_matches_position():
    for p0, p1, h, T in CASES:
        for t in np.linspace(0.05 * T, 0.95 * T, 7):
            e = 1e-6
            fd = (np.asarray(swing_foot(p0, p1, h, T, t + e)[0]) - np.asarray(swing_foot(p0, p1, h, T, t - e)[0])) / (2 * e)
            close(swing_foot(p0, p1, h, T, t)[1], fd, 1e-5)
