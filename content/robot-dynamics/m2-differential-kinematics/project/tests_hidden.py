import numpy as np

# Self-contained reference model (same arm as the starter), used to measure the result.
_D = [0.34, 0.0, 0.4, 0.0, 0.4, 0.0, 0.126]
_AL = [-np.pi / 2, np.pi / 2, np.pi / 2, -np.pi / 2, -np.pi / 2, np.pi / 2, 0.0]
_QMAX = np.radians([170, 120, 170, 120, 170, 120, 175])
_QMIN = -_QMAX
_VMAX = np.array([1.71, 1.71, 1.75, 2.27, 2.44, 3.14, 3.14])
_DT = 0.02


def _t_fkj(q):
    T = np.eye(4)
    z, p = [], []
    for i in range(7):
        z.append(T[:3, 2].copy())
        p.append(T[:3, 3].copy())
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(_AL[i]), np.sin(_AL[i])
        T = T @ np.array([[ct, -st * ca, st * sa, 0], [st, ct * ca, -ct * sa, 0], [0, sa, ca, _D[i]], [0, 0, 0, 1.0]])
    J = np.zeros((6, 7))
    for i in range(7):
        J[:3, i] = np.cross(z[i], T[:3, 3] - p[i])
        J[3:, i] = z[i]
    return T, J


def _t_rotvec(R):
    c = np.clip((np.trace(R) - 1) / 2, -1, 1)
    th = np.arccos(c)
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    return 0.5 * v if th < 1e-9 else th / (2 * np.sin(th)) * v


def _t_Rx(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def _t_simulate(q0, ref_fn, t_end):
    q = np.array(q0, float)
    out = {"ep": [], "eo": [], "w": [], "qd_ratio": [], "viol": 0, "finite": True}
    n = int(round(t_end / _DT))
    for k in range(n + 1):
        ref = ref_fn(k * _DT)
        T, J = _t_fkj(q)
        out["ep"].append(float(np.linalg.norm(ref["p"] - T[:3, 3])))
        out["eo"].append(float(np.linalg.norm(_t_rotvec(ref["R"] @ T[:3, :3].T))))
        out["w"].append(float(np.sqrt(max(np.linalg.det(J @ J.T), 0.0))))
        if k == n:
            break
        qd = np.asarray(controller_step(q.copy(), ref, _DT), dtype=float).reshape(-1)
        if qd.shape != (7,) or not np.all(np.isfinite(qd)):
            out["finite"] = False
            break
        out["qd_ratio"].append(float(np.max(np.abs(qd) / _VMAX)))
        q = q + _DT * qd
        if np.any(q > _QMAX) or np.any(q < _QMIN):
            out["viol"] += 1
    return out


# Figure-8 pose trajectory, starting exactly at the initial pose.
_Q0_8 = np.array([0.0, 0.6, 0.3, -1.3, 2.7, 1.0, 0.0])   # joint 5 starts 15 deg from its limit
_T0_8, _ = _t_fkj(_Q0_8)
_P8 = 8.0
_W8 = 2 * np.pi / _P8


def _t_ref8(t):
    p = _T0_8[:3, 3] + np.array([0.0, 0.15 * np.sin(_W8 * t), 0.08 * np.sin(2 * _W8 * t)])
    v = np.array([0.0, 0.15 * _W8 * np.cos(_W8 * t), 0.16 * _W8 * np.cos(2 * _W8 * t)])
    beta = np.radians(10.0)
    R = _t_Rx(beta * np.sin(_W8 * t)) @ _T0_8[:3, :3]
    w = np.array([beta * _W8 * np.cos(_W8 * t), 0.0, 0.0])
    return {"p": p, "R": R, "v": v, "w": w}


# A reference that stretches the elbow through full extension (a singular pose) and back.
_QA = np.array([0.0, 0.6, 0.3, -1.3, 0.3, 1.0, 0.0])
_QB = _QA.copy()
_QB[3] = 0.15
_P2 = 6.0


def _t_ref_sing(t):
    s = 0.5 - 0.5 * np.cos(2 * np.pi * t / _P2)
    sd = np.pi / _P2 * np.sin(2 * np.pi * t / _P2)
    qr = _QA + s * (_QB - _QA)
    T, J = _t_fkj(qr)
    tw = J @ (sd * (_QB - _QA))
    return {"p": T[:3, 3], "R": T[:3, :3], "v": tw[:3], "w": tw[3:]}


_RES = {}


def _t_run8():
    if "8" not in _RES:
        _RES["8"] = _t_simulate(_Q0_8, _t_ref8, _P8)
    return _RES["8"]


def _t_run_sing():
    if "s" not in _RES:
        _RES["s"] = _t_simulate(_QA, _t_ref_sing, _P2)
    return _RES["s"]


def test_manipulability_index():
    rng = np.random.default_rng(7)
    for _ in range(5):
        J = rng.normal(size=(6, 7))
        assert abs(manipulability(J) - np.sqrt(np.linalg.det(J @ J.T))) < 1e-9, "w must be sqrt(det(J J^T))"
    _, J = _t_fkj(np.zeros(7))
    assert abs(manipulability(J)) < 1e-6, "the stretched arm (q = 0) is singular, w must be 0"


def test_figure8_position_error_below_2mm():
    r = _t_run8()
    assert r["finite"], "controller returned a non-finite or wrongly shaped qdot"
    m = max(r["ep"]) * 1000
    assert m < 2.0, f"max position error {m:.3f} mm (must be < 2 mm)"


def test_figure8_orientation_error_below_1deg():
    r = _t_run8()
    assert r["finite"], "controller returned a non-finite or wrongly shaped qdot"
    m = np.degrees(max(r["eo"]))
    assert m < 1.0, f"max orientation error {m:.3f} deg (must be < 1 deg)"


def test_figure8_no_joint_limit_violation():
    r = _t_run8()
    assert r["finite"], "controller returned a non-finite or wrongly shaped qdot"
    assert r["viol"] == 0, f"joint limits violated on {r['viol']} steps (joint 5 starts 15 deg from its limit: use the null space)"
    assert max(r["qd_ratio"]) <= 1.0 + 1e-9, "a joint-rate command exceeded the joint velocity limit"


def test_near_singularity_no_blow_up():
    r = _t_run_sing()
    assert r["finite"], "controller returned a non-finite or wrongly shaped qdot near the singularity"
    peak = max(r["qd_ratio"])
    assert peak < 0.6, f"joint rates reached {peak:.2f} x the velocity limit near the singularity (the path needs < 0.35): damp the inverse"
    assert r["viol"] == 0, "joint limits violated near the singularity"
    assert max(r["ep"]) < 0.01, f"position error {max(r['ep']) * 1000:.2f} mm near the singularity (must stay < 10 mm)"
    assert r["ep"][-1] < 0.002, f"error after leaving the singularity {r['ep'][-1] * 1000:.3f} mm (must recover to < 2 mm)"


r8 = _t_run8()
rs = _t_run_sing()
__viz__ = {
    "t": [round(k * _DT, 3) for k in range(len(r8["ep"]))],
    "figure8_position_error_mm": [e * 1000 for e in r8["ep"]],
    "figure8_orientation_error_deg": [float(np.degrees(e)) for e in r8["eo"]],
    "figure8_manipulability": r8["w"],
    "singular_pass_manipulability": rs["w"],
    "singular_pass_position_error_mm": [e * 1000 for e in rs["ep"]],
}
