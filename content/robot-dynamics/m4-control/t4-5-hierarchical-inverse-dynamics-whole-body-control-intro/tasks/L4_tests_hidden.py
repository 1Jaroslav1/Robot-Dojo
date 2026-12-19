import numpy as np


def _t45l4_problems():
    rng = np.random.default_rng(454)
    out = []
    for _ in range(12):
        A = rng.normal(size=(3, 3)); M = A @ A.T + 2 * np.eye(3); h = rng.normal(size=3) * 5
        J1 = rng.normal(size=(2, 3)); J2 = rng.normal(size=(2, 3))
        b1 = rng.normal(size=2) * 10; b2 = rng.normal(size=2) * 10
        P = np.linalg.pinv(J1); x1 = P @ b1; N = np.eye(3) - P @ J1
        tau_ns = M @ (x1 + N @ np.linalg.pinv(J2 @ N, 1e-10) @ (b2 - J2 @ x1)) + h
        lim = 0.6 * np.max(np.abs(tau_ns))
        out.append({"J1": J1, "b1": b1, "J2": J2, "b2": b2, "M": M, "h": h,
                    "tau_min": -lim * np.ones(3), "tau_max": lim * np.ones(3), "tau_ns": tau_ns, "x_ns": x1 + N @ np.linalg.pinv(J2 @ N, 1e-10) @ (b2 - J2 @ x1)})
    return out


def test_comparison_numbers():
    global __viz__
    probs = _t45l4_problems()
    r = compare_methods([{k: v for k, v in p.items() if k not in ("tau_ns", "x_ns")} for p in probs])
    ns_v = max(max(0.0, np.max(p["tau_ns"] - p["tau_max"]), np.max(p["tau_min"] - p["tau_ns"])) for p in probs)
    ns_r = max(float(np.linalg.norm(p["J1"] @ p["x_ns"] - p["b1"])) for p in probs)
    __viz__ = {"method": ["null-space", "hierarchical QP"], "time_ms": [1000 * r["ns_time"], 1000 * r["qp_time"]],
               "max_violation_Nm": [r["ns_violation"], r["qp_violation"]]}
    assert r["ns_time"] > 0 and r["qp_time"] > 0, "times must be measured"
    assert r["qp_time"] > r["ns_time"], "the QP is expected to be slower than a closed-form projection"
    close(r["ns_violation"], ns_v, 1e-6)
    assert ns_v > 1.0, "problem set should make the projection violate the limits"
    assert r["qp_violation"] <= 1e-6, f"QP violates the torque limits by {r['qp_violation']:.3g} N m"
    close(r["ns_task1"], ns_r, 1e-6)
    assert r["qp_task1"] >= r["ns_task1"] - 1e-9, "with limits active the QP pays in task-1 accuracy"
