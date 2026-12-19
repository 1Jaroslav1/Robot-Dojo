import numpy as np

_L1, _L2 = 0.6, 0.5


def _t_fk(q):
    return np.array([_L1 * np.cos(q[0]) + _L2 * np.cos(q[0] + q[1]), _L1 * np.sin(q[0]) + _L2 * np.sin(q[0] + q[1])])


_Q0 = np.array([0.3, 1.2])
_PA = _t_fk(_Q0)
_PB = _PA + np.array([-0.2, 0.15])
_DT = 0.002
_AMAX = 4.0


def _t_run(T_move, t_end=2.0, K=10.0):
    q = _Q0.copy()
    qd_prev = np.zeros(2)
    out = {"qd": [], "acc": [], "err_end": None}
    for k in range(int(round(t_end / _DT))):
        qd = np.asarray(safe_track_step(q, qd_prev, k * _DT, _PA, _PB, T_move, K, _AMAX, _DT), float)
        out["acc"].append(float(np.max(np.abs(qd - qd_prev)) / _DT))
        out["qd"].append(qd.copy())
        qd_prev = qd
        q = q + _DT * qd
    out["err_end"] = float(np.linalg.norm(_t_fk(q) - _PB))
    out["qd"] = np.array(out["qd"])
    return out


def test_quintic_scaling():
    for T in [0.5, 2.0]:
        close(quintic_scaling(0.0, T), [0.0, 0.0], 1e-12)
        close(quintic_scaling(T, T), [1.0, 0.0], 1e-12)
        close(quintic_scaling(-1.0, T), [0.0, 0.0], 1e-12)
        close(quintic_scaling(T + 1, T), [1.0, 0.0], 1e-12)
        close(quintic_scaling(T / 2, T), [0.5, 15 / (8 * T)], 1e-12)
        h = 1e-6
        t = 0.37 * T
        close(quintic_scaling(t, T)[1], (quintic_scaling(t + h, T)[0] - quintic_scaling(t - h, T)[0]) / (2 * h), 1e-6)


def test_limit_acceleration_rule():
    prev = np.array([0.1, -0.2, 0.0])
    cmd = np.array([0.5, -0.2, -0.1])
    out = np.asarray(limit_acceleration(cmd, prev, 10.0, 0.01))
    d = cmd - prev
    close(out, prev + d * (0.1 / 0.4), 1e-12)
    close(limit_acceleration([0.15, -0.21, 0.0], prev, 10.0, 0.01), [0.15, -0.21, 0.0], 1e-15)


def test_gentle_move_starts_and_ends_at_rest():
    r = _t_run(1.5)
    assert max(r["acc"]) <= _AMAX + 1e-9, f"joint acceleration {max(r['acc']):.3f} > {_AMAX}"
    assert np.max(np.abs(r["qd"][0])) <= _AMAX * _DT + 1e-12, "must start from rest"
    assert np.max(np.abs(r["qd"][-1])) < 1e-3, "must end at rest"
    assert r["err_end"] < 1e-3, f"final error {r['err_end'] * 1000:.3f} mm"


def test_aggressive_move_respects_limit():
    r = _t_run(0.3)
    assert max(r["acc"]) <= _AMAX + 1e-9, f"joint acceleration {max(r['acc']):.3f} > {_AMAX}"
    assert max(r["acc"]) > _AMAX - 1e-6, "this move should hit the acceleration limit"
    assert r["err_end"] < 1e-3, f"final error {r['err_end'] * 1000:.3f} mm"
    assert np.max(np.abs(r["qd"][-1])) < 1e-3, "must end at rest"


try:
    _r = _t_run(0.3)
    __viz__ = {"t": [round(_DT * k, 4) for k in range(0, len(_r["acc"]), 5)],
               "qdot1": [float(v) for v in _r["qd"][::5, 0]], "qdot2": [float(v) for v in _r["qd"][::5, 1]],
               "max_joint_accel": _r["acc"][::5]}
except Exception:
    __viz__ = {}
