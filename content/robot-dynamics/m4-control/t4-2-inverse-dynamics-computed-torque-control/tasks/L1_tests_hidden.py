import numpy as np


def test_plan_answer():
    close(ctc_gains(10.0, 1.0), [100.0, 20.0], 1e-9)


def test_other_specs():
    for wn, z in [(5.0, 0.7), (20.0, 1.0), (3.0, 2.0)]:
        close(ctc_gains(wn, z), [wn * wn, 2 * z * wn], 1e-9)


def test_error_dynamics_are_critically_damped():
    global __viz__
    Kp, Kd = ctc_gains(10.0, 1.0)
    # perfect computed torque leaves e'' = -Kd e' - Kp e
    e, de, dt = 0.2, 0.0, 1e-4
    es = []
    for k in range(10000):
        de += dt * (-Kd * de - Kp * e)
        e += dt * de
        es.append(e)
    es = np.array(es); t = (np.arange(10000) + 1) * dt
    ref = 0.2 * (1 + 10 * t) * np.exp(-10 * t)
    __viz__ = {"t": t[::100].tolist(), "e": es[::100].tolist()}
    assert es.min() > -1e-4, "error crosses zero: underdamped"
    close(es, ref, 2e-3)
