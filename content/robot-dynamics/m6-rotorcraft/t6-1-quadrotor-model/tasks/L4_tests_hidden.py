import numpy as np

K = 6e-6
W_H = np.sqrt(9.81 / 4 / K)
P = {"m": 1.0, "g": 9.81, "J": np.diag([0.01, 0.01, 0.02]), "L": 0.2, "k": K, "b": 1.2e-7,
     "tau_m": 0.03, "omega_min": 100.0, "omega_max": 1100.0, "c_d": 0.5, "wind": np.zeros(3)}


def _rest():
    s = np.zeros(13); s[6] = 1.0
    return s


def test_saturate():
    close(saturate([50, 500, 2000, 1100], 100, 1100), [100, 500, 1100, 1100], 1e-12)


def test_lag_exact():
    close(rotor_lag_step(np.zeros(4), np.full(4, 1000.0), 0.03, 0.03), np.full(4, 632.1205588), 1e-5)
    w = np.full(4, 300.0)
    for _ in range(10):
        w = rotor_lag_step(w, np.full(4, 800.0), 0.05, 0.01)
    close(w, np.full(4, 800 - 500 * np.exp(-2.0)), 1e-6)


def test_drag_sign():
    close(drag_force([2, 0, -1], [3, 0, 0], 0.5), [0.5, 0, 0.5], 1e-12)


def test_command_is_saturated_in_step():
    s, w = step_full(_rest(), np.full(4, W_H), np.full(4, 5000.0), P, 0.01)
    assert np.all(w <= 1100 + 1e-9), "commands above omega_max must be clipped before the motor model"
    close(w, np.full(4, 1100 + (W_H - 1100) * np.exp(-0.01 / 0.03)), 1e-6)


def test_drag_decays_horizontal_speed():
    s = _rest(); s[3] = 2.0
    w = np.full(4, W_H)
    for _ in range(100):
        s, w = step_full(s, w, np.full(4, W_H), P, 0.01)
    close(s[3], 2.0 * np.exp(-0.5), 1e-4)
    close(s[2], 0.0, 1e-6)


def test_wind_pushes_hovering_drone():
    p = dict(P); p["wind"] = np.array([0.0, 3.0, 0.0])
    s = _rest(); w = np.full(4, W_H)
    for _ in range(100):
        s, w = step_full(s, w, np.full(4, W_H), p, 0.01)
    close(s[4], 3.0 * (1 - np.exp(-0.5)), 1e-4)


def test_motor_lag_delays_lift():
    # motors start at 0 and are commanded to hover: the drone sinks before the rotors spin up
    s = _rest(); w = np.zeros(4)
    for _ in range(20):
        s, w = step_full(s, w, np.full(4, W_H), P, 0.005)
    assert s[2] < -1e-3, "with motor lag the drone must lose some height first"
    assert s[2] > -0.5 * 9.81 * 0.1 ** 2, "but less than free fall"
