import numpy as np


def _ref(L, c):
    d = L / np.sqrt(2.0)
    return np.array([[1, 1, 1, 1],
                     [-d, d, d, -d],
                     [-d, -d, d, d],
                     [-c, c, -c, c]], float)


def test_matrix_values():
    for L, c in [(0.2, 0.02), (0.25, 0.0167), (0.1, 0.005)]:
        close(allocation_matrix(L, c), _ref(L, c), 1e-12)


def test_hover_gives_equal_thrusts():
    close(rotor_forces([9.81, 0, 0, 0], 0.2, 0.02), [2.4525] * 4, 1e-9)


def test_round_trip():
    rng = np.random.default_rng(6)
    A = _ref(0.22, 0.015)
    for _ in range(5):
        w = rng.normal(size=4) * [5, 0.3, 0.3, 0.05]
        close(A @ np.asarray(rotor_forces(w, 0.22, 0.015)), w, 1e-9)


def test_pure_yaw_pattern():
    f = np.asarray(rotor_forces([0, 0, 0, 0.04], 0.2, 0.02))
    close(f, [-0.5, 0.5, -0.5, 0.5], 1e-9)


def test_pure_roll_pattern():
    # positive roll torque: left rotors (2, 3) push more than right rotors (1, 4)
    f = np.asarray(rotor_forces([0, 0.1, 0, 0], 0.2, 0.02))
    assert f[1] > 0 and f[2] > 0 and f[0] < 0 and f[3] < 0, f
