import numpy as np

L, K, B = 0.2, 6e-6, 1.2e-7


def _ref(L, k, b):
    d = L / np.sqrt(2)
    return np.array([[k, k, k, k], [-k * d, k * d, k * d, -k * d], [-k * d, -k * d, k * d, k * d], [-b, b, -b, b]])


def test_matrix():
    close(np.asarray(mixer(L, K, B)) / K, _ref(L, K, B) / K, 1e-9)
    close(np.asarray(mixer(0.3, 1e-5, 2e-7)) / 1e-5, _ref(0.3, 1e-5, 2e-7) / 1e-5, 1e-9)


def test_hover_speeds():
    w = np.asarray(rotor_speeds([9.81, 0, 0, 0], L, K, B))
    close(w, np.full(4, np.sqrt(9.81 / 4 / K)), 1e-6)
    close(w[0], 639.33, 0.01)


def test_round_trip():
    wr = np.array([11.0, 0.05, -0.08, 0.01])
    w = np.asarray(rotor_speeds(wr, L, K, B))
    close(_ref(L, K, B) @ w ** 2, wr, 1e-9)


def test_sign_patterns():
    base = np.array([9.81, 0, 0, 0])
    w0 = np.asarray(rotor_speeds(base, L, K, B))
    dr = np.asarray(rotor_speeds(base + [0, 0.05, 0, 0], L, K, B)) - w0
    dp = np.asarray(rotor_speeds(base + [0, 0, 0.05, 0], L, K, B)) - w0
    dy = np.asarray(rotor_speeds(base + [0, 0, 0, 0.01], L, K, B)) - w0
    assert np.all(np.sign(dr) == [-1, 1, 1, -1]), dr   # roll right-side-up: left rotors faster
    assert np.all(np.sign(dp) == [-1, -1, 1, 1]), dp   # nose down: rear rotors faster
    assert np.all(np.sign(dy) == [-1, 1, -1, 1]), dy   # yaw left: clockwise rotors faster
