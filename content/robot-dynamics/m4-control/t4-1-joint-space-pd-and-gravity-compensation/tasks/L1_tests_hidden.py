import math
import numpy as np


def _t41l1_step(m, l, wn, q0, qd, T=1.5, dt=5e-4):
    Kp, Kd = critical_pd_gains(m, l, wn)
    I = m * l * l
    q, dq = q0, 0.0
    ts, qs = [0.0], [q0]
    for k in range(int(round(T / dt))):
        tau = float(pd_gravity_torque(q, dq, qd, Kp, Kd, m, l))
        ddq = (tau - m * 9.81 * l * math.cos(q)) / I
        dq += dt * ddq
        q += dt * dq
        ts.append((k + 1) * dt); qs.append(q)
    return np.array(ts), np.array(qs)


def test_gains_several():
    for m, l, wn in [(1.0, 0.5, 8.0), (2.0, 0.3, 12.0), (0.5, 1.0, 5.0)]:
        I = m * l * l
        Kp, Kd = critical_pd_gains(m, l, wn)
        close([Kp, Kd], [I * wn ** 2, 2 * I * wn], 1e-6)


def test_zeta_is_one():
    Kp, Kd = critical_pd_gains(1.5, 0.4, 9.0)
    I = 1.5 * 0.16
    zeta = Kd / (2.0 * math.sqrt(Kp * I))
    assert abs(zeta - 1.0) < 1e-6, f"zeta = {zeta:.4f}, expected 1"


def test_step_response_critically_damped():
    global __viz__
    m, l, wn, q0, qd = 1.0, 0.5, 8.0, -0.4, 0.6
    t, q = _t41l1_step(m, l, wn, q0, qd)
    e0 = q0 - qd
    ref = qd + e0 * (1 + wn * t) * np.exp(-wn * t)
    __viz__ = {"t": t[::10].tolist(), "q": q[::10].tolist(), "q_ideal_zeta1": ref[::10].tolist()}
    over = (q.max() - qd) / abs(e0)
    assert over < 0.002, f"overshoot {100 * over:.2f}% (critically damped must not overshoot)"
    err = float(np.max(np.abs(q - ref)))
    assert err < 3e-3, f"response differs from the zeta = 1 curve by {err:.4f} rad"
    assert abs(q[-1] - qd) < 1e-3, f"final error {abs(q[-1] - qd):.4f} rad"
