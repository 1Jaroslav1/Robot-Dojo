import numpy as np

P = {"m": 1.0, "g": 9.81, "J": np.diag([0.01, 0.01, 0.02]), "L": 0.2, "c": 0.02}


def _rest():
    s = np.zeros(13); s[6] = 1.0
    return s


def _run(s, f, n, dt, params=P):
    for _ in range(n):
        s = np.asarray(step(s, f, params, dt), float)
    return s


def test_hover_stays_still():
    s = _run(_rest(), [2.4525] * 4, 100, 0.01)
    close(s[:6], np.zeros(6), 1e-9)
    close(s[6:], [1, 0, 0, 0, 0, 0, 0], 1e-9)


def test_free_fall():
    s = _run(_rest(), [0, 0, 0, 0], 100, 0.01)
    close(s[2], -0.5 * 9.81 * 1.0 ** 2, 1e-6)
    close(s[5], -9.81, 1e-6)


def test_yaw_spin_up():
    # f = hover + yaw pattern: tau_z = 4 * 0.02 * 0.1 = 0.008 N m
    f = np.array([2.4525 - 0.1, 2.4525 + 0.1, 2.4525 - 0.1, 2.4525 + 0.1])
    s = _run(_rest(), f, 50, 0.01)
    close(s[12], 0.008 / 0.02 * 0.5, 1e-6)
    yaw = 0.5 * 0.4 * 0.5 ** 2
    close(s[6:10], [np.cos(yaw / 2), 0, 0, np.sin(yaw / 2)], 1e-6)


def test_constant_rate_quaternion():
    s = _rest(); s[2] = 5.0; s[10:13] = [0, 0, 3.0]
    s = _run(s, [2.4525] * 4, 100, 0.005)
    close(s[6:10], [np.cos(0.75), 0, 0, np.sin(0.75)], 1e-6)


def test_tilt_accelerates_forward():
    # pitch nose-down about +y by 0.2 rad: thrust tips toward +x
    th = 0.2
    s = _rest(); s[6:10] = [np.cos(th / 2), 0, np.sin(th / 2), 0]
    T = 9.81 / np.cos(th)
    s = _run(s, [T / 4] * 4, 50, 0.01)
    close(s[3], 9.81 * np.tan(th) * 0.5, 1e-6)
    close(s[5], 0.0, 1e-6)


def _ref_step(s, f, p, dt):
    def qm(a, b):
        w1, x1, y1, z1 = a; w2, x2, y2, z2 = b
        return np.array([w1*w2 - x1*x2 - y1*y2 - z1*z2, w1*x2 + x1*w2 + y1*z2 - z1*y2,
                         w1*y2 - x1*z2 + y1*w2 + z1*x2, w1*z2 + x1*y2 - y1*x2 + z1*w2])

    def R(q):
        q = q / np.linalg.norm(q); w, x, y, z = q
        return np.array([[1 - 2*(y*y + z*z), 2*(x*y - w*z), 2*(x*z + w*y)],
                         [2*(x*y + w*z), 1 - 2*(x*x + z*z), 2*(y*z - w*x)],
                         [2*(x*z - w*y), 2*(y*z + w*x), 1 - 2*(x*x + y*y)]])
    d = p["L"] / np.sqrt(2); c = p["c"]
    wr = np.array([[1, 1, 1, 1], [-d, d, d, -d], [-d, -d, d, d], [-c, c, -c, c]]) @ f
    J = p["J"]; Ji = np.linalg.inv(J)

    def F(x):
        w = x[10:13]
        return np.concatenate([x[3:6], wr[0] / p["m"] * R(x[6:10])[:, 2] - [0, 0, p["g"]],
                               0.5 * qm(x[6:10], np.r_[0.0, w]), Ji @ (wr[1:] - np.cross(w, J @ w))])
    k1 = F(s); k2 = F(s + dt / 2 * k1); k3 = F(s + dt / 2 * k2); k4 = F(s + dt * k3)
    n = s + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4); n[6:10] /= np.linalg.norm(n[6:10])
    return n


def test_random_tumble_matches_reference_and_unit_norm():
    p = {"m": 0.8, "g": 9.81, "J": np.array([[0.012, 0.001, 0], [0.001, 0.015, 0], [0, 0, 0.025]]),
         "L": 0.18, "c": 0.016}
    rng = np.random.default_rng(61)
    q0 = rng.normal(size=4); q0 /= np.linalg.norm(q0)
    s = np.r_[rng.normal(size=6), q0, rng.normal(size=3) * 4]
    r = s.copy()
    f = np.array([1.5, 2.5, 1.8, 2.2])
    for _ in range(100):
        s = np.asarray(step(s, f, p, 0.005), float)
        r = _ref_step(r, f, p, 0.005)
        assert abs(np.linalg.norm(s[6:10]) - 1) < 1e-9, "quaternion must stay unit length"
    q_s = s[6:10] * np.sign(s[6] if s[6] != 0 else 1); q_r = r[6:10] * np.sign(r[6] if r[6] != 0 else 1)
    close(np.r_[s[:6], q_s, s[10:]], np.r_[r[:6], q_r, r[10:]], 1e-4)
