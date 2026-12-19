import numpy as np

_L1, _L2 = 0.6, 0.5


def _t_fk(q):
    return np.array([_L1 * np.cos(q[0]) + _L2 * np.cos(q[0] + q[1]), _L1 * np.sin(q[0]) + _L2 * np.sin(q[0] + q[1])])


_Q0 = np.array([0.3, 1.2])
_R, _P = 0.1, 2.0
_C = _t_fk(_Q0) - np.array([_R, 0.0])


def _t_run(dt=0.002, periods=2, K=20.0):
    q = _Q0.copy()
    errs = []
    for k in range(int(round(periods * _P / dt))):
        p_d, v_d = circle_reference(k * dt, _C, _R, _P)
        errs.append(float(np.linalg.norm(np.asarray(p_d) - _t_fk(q))))
        q = q + dt * np.asarray(track_step(q, p_d, v_d, K), float)
    return errs


def test_reference_values():
    for t in [0.0, 0.3, 1.1, 1.75]:
        p, v = circle_reference(t, _C, _R, _P)
        w = 2 * np.pi / _P
        close(p, _C + _R * np.array([np.cos(w * t), np.sin(w * t)]), 1e-12)
        close(v, _R * w * np.array([-np.sin(w * t), np.cos(w * t)]), 1e-12)


def test_step_achieves_commanded_velocity():
    q = np.array([0.4, 1.0])
    p_d, v_d = np.array([0.7, 0.6]), np.array([0.1, -0.2])
    qd = np.asarray(track_step(q, p_d, v_d, 5.0))
    h = 1e-6
    v = (_t_fk(q + h * qd) - _t_fk(q - h * qd)) / (2 * h)
    close(v, v_d + 5.0 * (p_d - _t_fk(q)), 1e-6)


def test_circle_error_below_1mm():
    e = _t_run()
    assert max(e) < 1e-3, f"max tracking error {max(e) * 1000:.3f} mm (must be < 1 mm)"


try:
    _e = _t_run()
    __viz__ = {"t": [round(0.002 * k, 4) for k in range(0, len(_e), 5)], "error_mm": [1000 * v for v in _e[::5]]}
except Exception:
    __viz__ = {}
