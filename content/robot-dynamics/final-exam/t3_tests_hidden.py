import numpy as np

_G = 9.81
_NOM = dict(m1=2.0, m2=1.5, l1=0.6, lc1=0.3, lc2=0.25, I1=0.06, I2=0.03)


def _M(q, p):
    c2 = np.cos(q[1])
    m11 = p["I1"] + p["I2"] + p["m1"] * p["lc1"]**2 + p["m2"] * (p["l1"]**2 + p["lc2"]**2 + 2 * p["l1"] * p["lc2"] * c2)
    m12 = p["I2"] + p["m2"] * (p["lc2"]**2 + p["l1"] * p["lc2"] * c2)
    return np.array([[m11, m12], [m12, p["I2"] + p["m2"] * p["lc2"]**2]])


def _b(q, dq, p):
    h = p["m2"] * p["l1"] * p["lc2"] * np.sin(q[1])
    return np.array([-h * (2 * dq[0] * dq[1] + dq[1]**2), h * dq[0]**2])


def _g(q, p):
    g2 = p["m2"] * p["lc2"] * _G * np.cos(q[0] + q[1])
    return np.array([(p["m1"] * p["lc1"] + p["m2"] * p["l1"]) * _G * np.cos(q[0]) + g2, g2])


def _ref(t):
    w = np.array([2.0, 3.0])
    a = np.array([0.5, 0.4])
    q0 = np.array([0.3, 0.6])
    return q0 + a * np.sin(w * t), a * w * np.cos(w * t), -a * w**2 * np.sin(w * t)


def _simulate(p_true, x0, T=2.0, dt=2e-3, kp=100.0, kd=20.0):
    x = np.array(x0, float)
    ts, errs = [], []
    n = int(round(T / dt))
    for k in range(n):
        t = k * dt
        qd, dqd, ddqd = _ref(t)
        tau = np.asarray(computed_torque(x[:2].copy(), x[2:].copy(), qd, dqd, ddqd, kp, kd), float)

        def f(y):
            return np.concatenate([y[2:], np.linalg.solve(_M(y[:2], p_true), tau - _b(y[:2], y[2:], p_true) - _g(y[:2], p_true))])
        k1 = f(x); k2 = f(x + dt / 2 * k1); k3 = f(x + dt / 2 * k2); k4 = f(x + dt * k3)
        x = x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        ts.append(t + dt); errs.append(_ref(t + dt)[0] - x[:2])
    return np.array(ts), np.array(errs)


def test_torque_formula_at_random_states():
    rng = np.random.default_rng(11)
    for _ in range(8):
        q, dq, qd, dqd, ddqd = (rng.uniform(-2, 2, 2) for _ in range(5))
        kp, kd = rng.uniform(20, 200), rng.uniform(5, 30)
        v = ddqd + kd * (dqd - dq) + kp * (qd - q)
        expected = _M(q, _NOM) @ v + _b(q, dq, _NOM) + _g(q, _NOM)
        close(np.asarray(computed_torque(q, dq, qd, dqd, ddqd, kp, kd), float), expected, 1e-9)


def test_tracking_with_exact_model():
    global __viz__
    qd0, dqd0, _ = _ref(0.0)
    x0 = np.concatenate([qd0 + np.array([0.2, -0.15]), dqd0])
    ts, e = _simulate(_NOM, x0)
    __viz__ = {"t": ts[::10].tolist(), "error_q1": e[::10, 0].tolist(), "error_q2": e[::10, 1].tolist()}
    late = np.abs(e[ts >= 1.0]).max()
    assert late < 2e-3, f"max tracking error after 1 s is {late:.3g} rad (needs < 2e-3)"
    # the initial error must decay like a critically damped 2nd-order system (kp=100, kd=20: e ~ (1+10t) e^-10t)
    i = int(np.argmin(np.abs(ts - 0.5)))
    expected = (1 + 10 * 0.5) * np.exp(-10 * 0.5) * np.array([-0.2, 0.15])  # e0 = q_d - q
    close(e[i], expected, 2e-3)


def test_tracking_with_10_percent_model_error():
    p_true = dict(_NOM, m2=_NOM["m2"] * 1.1, I2=_NOM["I2"] * 1.1, m1=_NOM["m1"] * 0.9)
    qd0, dqd0, _ = _ref(0.0)
    ts, e = _simulate(p_true, np.concatenate([qd0, dqd0]), kp=400.0, kd=40.0)
    worst = np.abs(e).max()
    assert worst < 0.025, f"max tracking error with model error (kp=400, kd=40) is {worst:.3g} rad (needs < 0.025)"
