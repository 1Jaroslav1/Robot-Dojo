import numpy as np

M, J, G, CD, DT = 1.0, 0.01, 9.81, 0.3, 0.005


def _gust(seed):
    rng = np.random.default_rng(seed)
    fr = rng.uniform(0.3, 2.0, size=(2, 3)); ph = rng.uniform(0, 2 * np.pi, size=(2, 3))
    base = rng.uniform(-1, 1, size=2)

    def w(t):
        v = base + np.sum(np.sin(fr * t + ph), axis=1) / 3.0 * 1.5
        n = np.linalg.norm(v)
        return v * (3.0 / n) if n > 3.0 else v
    return w


def _sim(ctrl, waypoints, hold, wind, s0):
    s = np.array(s0, float); log = []
    t = 0.0
    for wp in waypoints:
        for _ in range(int(round(hold / DT))):
            T, tau = ctrl.control(tuple(s), wp, DT)
            T = float(np.clip(T, 0.0, 2.5 * M * G)); tau = float(np.clip(tau, -1.0, 1.0))
            w = wind(t)
            ax = T / M * np.sin(s[2]) - CD / M * (s[3] - w[0])
            az = T / M * np.cos(s[2]) - G - CD / M * (s[4] - w[1])
            s[3:6] += DT * np.array([ax, az, tau / J])
            s[0:3] += DT * s[3:6]
            t += DT
            log.append((t, s[0], s[1], wp[0], wp[1]))
            assert np.all(np.isfinite(s)), "simulation blew up"
    return np.array(log)


def test_hover_output():
    c = CascadedPID(M, J)
    T, tau = c.control((0, 1, 0, 0, 0, 0), (0, 1), DT)
    close(T, M * G, 1e-6)
    close(tau, 0.0, 1e-9)


def test_forward_error_tilts_forward():
    c = CascadedPID(M, J)
    T, tau = c.control((0, 1, 0, 0, 0, 0), (1, 1), DT)
    assert tau > 0, "a target ahead (+x) must pitch the drone toward +x (positive tau)"


def test_steady_wind_rejected():
    log = _sim(CascadedPID(M, J), [(0.0, 1.0)], 8.0, lambda t: np.array([3.0, 0.0]), (0, 1, 0, 0, 0, 0))
    err = np.hypot(log[-1, 1] - 0.0, log[-1, 2] - 1.0)
    assert err < 0.02, f"steady error {err:.3f} m in a constant 3 m/s wind: add an integral term"


def test_waypoints_in_gusts_under_10cm():
    wps = [(1.0, 1.5), (2.0, 1.0), (2.0, 2.0), (0.5, 1.5)]
    errs = []
    for seed in (1, 2):
        log = _sim(CascadedPID(M, J), wps, 4.0, _gust(seed), (0, 1, 0, 0, 0, 0))
        n = int(round(4.0 / DT)); last = int(round(1.0 / DT))
        for i in range(len(wps)):
            seg = log[(i + 1) * n - last:(i + 1) * n]
            errs.append(float(np.max(np.hypot(seg[:, 1] - seg[:, 3], seg[:, 2] - seg[:, 4]))))
    globals()["__viz__"] = {"t": log[:, 0][::10].tolist(), "x": log[:, 1][::10].tolist(),
                            "z": log[:, 2][::10].tolist(), "x_ref": log[:, 3][::10].tolist(),
                            "z_ref": log[:, 4][::10].tolist()}
    assert max(errs) < 0.10, f"max error in the last second at a waypoint {max(errs):.3f} m (need under 0.10 m)"
