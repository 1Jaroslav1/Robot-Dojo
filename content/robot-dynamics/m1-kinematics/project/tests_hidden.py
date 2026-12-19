import numpy as np

_DOJO6 = [(0.0, np.pi / 2, 0.30, 0.0), (0.40, 0.0, 0.0, np.pi / 2), (0.05, np.pi / 2, 0.0, 0.0),
          (0.0, -np.pi / 2, 0.35, 0.0), (0.0, np.pi / 2, 0.0, 0.0), (0.0, 0.0, 0.08, 0.0)]
_UR5 = [(0, np.pi / 2, 0.089159, 0), (-0.425, 0, 0, 0), (-0.39225, 0, 0, 0),
        (0, np.pi / 2, 0.10915, 0), (0, -np.pi / 2, 0.09465, 0), (0, 0, 0.0823, 0)]


def _skew(w):
    return np.array([[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]])


def _home_frames(table):
    # frames at q = 0, built from elementary motions (not dh_transform)
    out = [np.eye(4)]
    for a, al, d, off in table:
        ct, st, ca, sa = np.cos(off), np.sin(off), np.cos(al), np.sin(al)
        Rz = np.eye(4); Rz[:2, :2] = [[ct, -st], [st, ct]]
        Rx = np.eye(4); Rx[1:3, 1:3] = [[ca, -sa], [sa, ca]]
        Tz = np.eye(4); Tz[2, 3] = d
        Tx = np.eye(4); Tx[0, 3] = a
        out.append(out[-1] @ Rz @ Tz @ Tx @ Rx)
    return out


def _exp_screw(w, v, th):
    K = _skew(w)
    R = np.eye(3) + np.sin(th) * K + (1 - np.cos(th)) * K @ K
    G = np.eye(3) * th + (1 - np.cos(th)) * K + (th - np.sin(th)) * K @ K
    T = np.eye(4)
    T[:3, :3], T[:3, 3] = R, G @ v
    return T


def _poe_frames(table, q):
    """Product of exponentials: T_0i(q) = e^[S1]q1 ... e^[Si]qi M_i, with joint i about z of frame i-1 at home."""
    M = _home_frames(table)
    out, E = [np.eye(4)], np.eye(4)
    for i, qi in enumerate(q):
        w = M[i][:3, 2]
        p = M[i][:3, 3]
        E = E @ _exp_screw(w, -np.cross(w, p), qi)
        out.append(E @ M[i + 1])
    return out


def _rot_err(C, C_ref):
    R = C_ref.T @ C
    v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    return float(np.arctan2(np.linalg.norm(v), np.trace(R) - 1.0))


def _assert_pose(T, T_ref, label):
    T = np.asarray(T, float)
    assert T.shape == (4, 4), f"{label}: shape {T.shape}"
    pe = float(np.linalg.norm(T[:3, 3] - T_ref[:3, 3]))
    re = _rot_err(T[:3, :3], T_ref[:3, :3])
    assert pe < 1e-6, f"{label}: position error {pe:.3g} m"
    assert re < 1e-6, f"{label}: rotation error {re:.3g} rad"


def _configs(seed, n=20):
    return np.random.default_rng(seed).uniform(-np.pi, np.pi, (n, 6))


def test_pc1_dojo6_twenty_configurations():
    for k, q in enumerate(_configs(171)):
        _assert_pose(fk(_DOJO6, q), _poe_frames(_DOJO6, q)[-1], f"config {k}")


def test_pc1_dojo6_home_pose():
    # q = 0 is the home pose: compare with the PoE reference and the elementary home frames
    T = np.asarray(fk(_DOJO6, np.zeros(6)), float)
    _assert_pose(T, _poe_frames(_DOJO6, np.zeros(6))[-1], "home")
    close(T[:3, 3], _home_frames(_DOJO6)[-1][:3, 3], 1e-12)


def test_pc1_ur5_like_arm():
    close(np.asarray(fk(_UR5, np.zeros(6)), float)[:3, 3], [-0.81725, -0.19145, -0.005491], 1e-9)
    for k, q in enumerate(_configs(172, 10)):
        _assert_pose(fk(_UR5, q), _poe_frames(_UR5, q)[-1], f"UR5 config {k}")


def test_pc1_random_table():
    rng = np.random.default_rng(173)
    table = [tuple(r) for r in np.column_stack([rng.uniform(-0.5, 0.5, 6), rng.uniform(-np.pi, np.pi, 6),
                                                rng.uniform(-0.3, 0.3, 6), rng.uniform(-1, 1, 6)])]
    for k, q in enumerate(_configs(174, 5)):
        _assert_pose(fk(table, q), _poe_frames(table, q)[-1], f"random table config {k}")


def test_pc2_all_frames():
    global __viz__
    q = _configs(175, 1)[0]
    frames = fk_all(_DOJO6, q)
    assert len(frames) == 7, f"fk_all must return 7 frames (T_00..T_06), got {len(frames)}"
    ref = _poe_frames(_DOJO6, q)
    close(frames[0], np.eye(4), 1e-15)
    for i in range(7):
        _assert_pose(frames[i], ref[i], f"frame {i}")
    O = np.array([np.asarray(F, float)[:3, 3] for F in frames])
    __viz__ = {"origins_x": O[:, 0].tolist(), "origins_y": O[:, 1].tolist(), "origins_z": O[:, 2].tolist(),
               "q": [float(v) for v in q]}
    close(fk(_DOJO6, q), frames[-1], 1e-15)


def test_rotation_error_values():
    def rz(t):
        return np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1.0]])
    rng = np.random.default_rng(176)
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    C0 = Q * np.sign(np.linalg.det(Q))
    for ang in (0.0, 2e-7, 1e-3, 0.5, 2.0, 3.0):
        close(rotation_error(C0 @ rz(ang), C0), ang, 1e-12)


def test_pose_error_values():
    T = np.eye(4)
    T2 = np.eye(4)
    T2[:3, 3] = [3e-7, 4e-7, 0.0]
    pe, re = pose_error(T2, T)
    close([pe, re], [5e-7, 0.0], 1e-15)
