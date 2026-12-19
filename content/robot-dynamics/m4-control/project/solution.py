import numpy as np

_state = {}


def reset():
    _state.clear()


def wiping_controller(q, dq, t, F_meas, model, task):
    q = np.asarray(q, float); dq = np.asarray(dq, float); n = len(q)
    dt = task["dt"]; th = task["t_hat"]; nh = task["n_hat"]
    M = model["M"](q); b = model["b"](q, dq); g = model["g"](q); J = model["J"](q)
    x = model["fk"](q); v = J @ dq
    s = (x - task["p0"]) @ th; ds = v @ th; dn = v @ nh

    # 1) motion along the table: PID-like on s (the integral absorbs friction and payload error)
    es = task["s_d"](t) - s
    _state["is"] = _state.get("is", 0.0) + es * dt
    a_t = task["dds_d"](t) + 40.0 * (task["ds_d"](t) - ds) + 400.0 * es + 800.0 * _state["is"]
    # normal direction: only damping in the motion part, the force loop sets the push
    a = a_t * th + (-40.0 * dn) * nh
    Minv_JT = np.linalg.solve(M, J.T)
    Lam = np.linalg.inv(J @ Minv_JT)
    F = Lam @ (a - model["Jdot_dq"](q, dq)) + Lam @ (Minv_JT.T @ b)

    # 2) force along -n_hat: feed-forward + PI on the measured force (integrate only in contact)
    ef = task["F_d"] - F_meas
    if F_meas > 0.0:
        _state["if"] = _state.get("if", 0.0) + ef * dt
    F = F - (task["F_d"] + 1.0 * ef + 20.0 * _state.get("if", 0.0)) * nh

    # 3) posture in the null space (dynamically consistent)
    NT = np.eye(n) - J.T @ (Minv_JT @ Lam).T
    tau0 = 20.0 * (task["q_posture"] - q) - 4.0 * dq
    return J.T @ F + g + NT @ tau0
