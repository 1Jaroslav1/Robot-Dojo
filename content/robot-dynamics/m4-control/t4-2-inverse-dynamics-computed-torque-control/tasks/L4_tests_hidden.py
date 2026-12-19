import numpy as np

_G = 9.81; _L1, _L2 = 0.6, 0.4; _M1, _M2 = 2.0, 1.0; _MP = 1.5


def _t42l4_dyn(q, dq, m2):
    c1, c2, s2, c12 = np.cos(q[0]), np.cos(q[1]), np.sin(q[1]), np.cos(q[0] + q[1])
    M = np.array([[_M1 * _L1 ** 2 + m2 * (_L1 ** 2 + _L2 ** 2 + 2 * _L1 * _L2 * c2), m2 * (_L2 ** 2 + _L1 * _L2 * c2)],
                  [m2 * (_L2 ** 2 + _L1 * _L2 * c2), m2 * _L2 ** 2]])
    h = m2 * _L1 * _L2 * s2
    C = np.array([[-h * dq[1], -h * (dq[0] + dq[1])], [h * dq[0], 0.0]])
    g = np.array([(_M1 + m2) * _G * _L1 * c1 + m2 * _G * _L2 * c12, m2 * _G * _L2 * c12])
    return M, C, g


_MODEL = {"M": lambda q: _t42l4_dyn(q, np.zeros(2), _M2)[0],
          "C": lambda q, dq: _t42l4_dyn(q, dq, _M2)[1],
          "g": lambda q: _t42l4_dyn(q, np.zeros(2), _M2)[2]}


def _t42l4_traj(t):
    A = np.array([0.6, 0.8]); W = np.array([1.5, 2.3]); Q0 = np.array([0.2, 0.8])
    return Q0 + A * np.sin(W * t), A * W * np.cos(W * t), -A * W ** 2 * np.sin(W * t)


def _t42l4_run(gamma, T=4.0, dt=2e-3):
    ctl = SlotineLi(_MODEL, np.diag([5.0, 5.0]), np.diag([10.0, 4.0]), gamma, 0.0)
    q, dq, _ = _t42l4_traj(0.0); q = q.copy(); dq = dq.copy()
    es, ah = [], []
    for k in range(int(round(T / dt))):
        qd, dqd, ddqd = _t42l4_traj(k * dt)
        tau = np.asarray(ctl.torque(q.copy(), dq.copy(), qd, dqd, ddqd, dt), float)
        M, C, g = _t42l4_dyn(q, dq, _M2 + _MP)
        dq = dq + dt * np.linalg.solve(M, tau - C @ dq - g)
        q = q + dt * dq
        es.append(np.linalg.norm(q - _t42l4_traj((k + 1) * dt)[0])); ah.append(float(ctl.a_hat))
    return np.array(es), np.array(ah)


def test_regressor_is_payload_share():
    rng = np.random.default_rng(7)
    for _ in range(4):
        q, dq, a, b = rng.normal(size=(4, 2))
        M0, C0, g0 = _t42l4_dyn(q, dq, _M2); M1, C1, g1 = _t42l4_dyn(q, dq, _M2 + 1.0)
        close(regressor(q, dq, a, b), (M1 - M0) @ b + (C1 - C0) @ a + (g1 - g0), 1e-8)


def test_adaptation_recovers_tracking_and_payload():
    global __viz__
    e_fix, _ = _t42l4_run(0.0)
    e_ad, ah = _t42l4_run(3.0)
    __viz__ = {"t": (np.arange(len(e_ad))[::25] * 2e-3).tolist(), "error_adaptive": e_ad[::25].tolist(),
               "error_fixed_model": e_fix[::25].tolist(), "payload_estimate": ah[::25].tolist()}
    tail = slice(-500, None)
    r_fix = np.sqrt(np.mean(e_fix[tail] ** 2)); r_ad = np.sqrt(np.mean(e_ad[tail] ** 2))
    assert r_ad < 0.3 * r_fix, f"last-second RMS: adaptive {r_ad:.4f} vs fixed {r_fix:.4f} rad"
    assert abs(ah[-1] - _MP) < 0.3, f"payload estimate {ah[-1]:.3f} kg, true {_MP} kg"
