import math
import numpy as np

_M, _Lp, _G = 1.0, 0.5, 9.81
_I = _M * _Lp ** 2


def _t41l4_run(step, q0, qd, T=4.0, dt=1e-3):
    q, dq = q0, 0.0
    qs, us = [], []
    for _ in range(int(round(T / dt))):
        u = float(step(q, dq, qd))
        us.append(u)
        dq += dt * (u - _M * _G * _Lp * math.cos(q)) / _I
        q += dt * dq
        qs.append(q)
    return np.array(qs), np.array(us)


def _t41l4_naive(Kp, Ki, Kd, tau_max, dt):
    st = {"i": 0.0}

    def step(q, dq, qd):
        e = qd - q
        st["i"] += e * dt
        return max(-tau_max, min(tau_max, Kp * e + Ki * st["i"] - Kd * dq))
    return step


def test_torque_limit_respected():
    qs, us = _t41l4_run(make_pid(20.0, 30.0, 2.0, 6.0, 1e-3), -math.pi / 2, math.pi / 4)
    assert np.max(np.abs(us)) <= 6.0 + 1e-9, f"max |tau| = {np.max(np.abs(us)):.3f} > 6"


def test_anti_windup_removes_offset_without_big_overshoot():
    global __viz__
    qd = math.pi / 4
    qs, us = _t41l4_run(make_pid(20.0, 30.0, 2.0, 6.0, 1e-3), -math.pi / 2, qd)
    qn, _ = _t41l4_run(_t41l4_naive(20.0, 30.0, 2.0, 6.0, 1e-3), -math.pi / 2, qd)
    __viz__ = {"t": (np.arange(len(qs))[::20] * 1e-3).tolist(), "q_anti_windup": qs[::20].tolist(),
               "q_naive_pid": qn[::20].tolist(), "q_d": [qd] * len(qs[::20])}
    assert abs(qs[-1] - qd) < 2e-3, f"final error {abs(qs[-1] - qd):.4f} rad (the integral term must remove the gravity offset)"
    over = qs.max() - qd
    assert over < 0.3, f"overshoot {over:.3f} rad: the integrator still winds up"
    assert over < 0.25 * (qn.max() - qd), "anti-windup should beat the naive PID clearly"


def test_second_case():
    qd = 0.3
    qs, us = _t41l4_run(make_pid(25.0, 50.0, 2.5, 5.5, 1e-3), -1.2, qd)
    assert np.max(np.abs(us)) <= 5.5 + 1e-9
    assert abs(qs[-1] - qd) < 2e-3, f"final error {abs(qs[-1] - qd):.4f} rad"
    assert qs.max() - qd < 0.3, f"overshoot {qs.max() - qd:.3f} rad"
