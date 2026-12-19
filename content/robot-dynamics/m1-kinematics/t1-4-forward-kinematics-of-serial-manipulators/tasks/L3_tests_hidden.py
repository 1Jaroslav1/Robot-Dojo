import numpy as np

_UR5 = [(0, np.pi / 2, 0.089159, 0), (-0.425, 0, 0, 0), (-0.39225, 0, 0, 0),
        (0, np.pi / 2, 0.10915, 0), (0, -np.pi / 2, 0.09465, 0), (0, 0, 0.0823, 0)]


def _rz(t):
    T = np.eye(4)
    T[:2, :2] = [[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]
    return T


def _rx(t):
    T = np.eye(4)
    T[1:3, 1:3] = [[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]
    return T


def _tr(x, y, z):
    T = np.eye(4)
    T[:3, 3] = [x, y, z]
    return T


def _ref(table, q):
    T = np.eye(4)
    for (a, al, d, off), qi in zip(table, q):
        T = T @ _rz(qi + off) @ _tr(0, 0, d) @ _tr(a, 0, 0) @ _rx(al)
    return T


def test_dh_transform_entries():
    a, al, d, th = 0.3, 0.7, -0.2, 1.1
    T = np.asarray(dh_transform(a, al, d, th), float)
    close(T, _rz(th) @ _tr(0, 0, d) @ _tr(a, 0, 0) @ _rx(al), 1e-12)
    close(T[3], [0, 0, 0, 1], 0)


def test_planar_2r_table():
    table = [(1.0, 0.0, 0.0, 0.0), (0.7, 0.0, 0.0, 0.0)]
    for q in ([0.0, np.pi / 2], [0.4, -1.3]):
        T = np.asarray(fk_dh(table, q), float)
        close(T[:2, 3], [np.cos(q[0]) + 0.7 * np.cos(q[0] + q[1]), np.sin(q[0]) + 0.7 * np.sin(q[0] + q[1])], 1e-12)


def test_ur5_reference_poses():
    close(fk_dh(_UR5, np.zeros(6)), [[1, 0, 0, -0.81725], [0, 0, -1, -0.19145], [0, 1, 0, -0.005491], [0, 0, 0, 1]], 1e-9)
    close(fk_dh(_UR5, [0.5, -1.0, 1.2, -0.3, 0.8, 1.5]),
          [[0.154754356314, -0.943699036172, -0.292375132887, -0.518913650569],
           [0.026720480985, 0.299830120848, -0.953618327492, -0.473196980689],
           [0.987591567956, 0.139764186262, 0.071616109507, 0.280572985108],
           [0, 0, 0, 1]], 1e-9)
    close(fk_dh(_UR5, [np.pi / 2, -np.pi / 2, 0, -np.pi / 2, 0, 0]),
          [[0, 0, 1, 0.19145], [-1, 0, 0, 0], [0, -1, 0, 1.001059], [0, 0, 0, 1]], 1e-9)


def test_theta_offsets():
    table = [(0.5, 0.0, 0.0, np.pi / 2), (0.5, 0.0, 0.0, -np.pi / 2)]
    close(np.asarray(fk_dh(table, [0.0, 0.0]), float)[:3, 3], [0.5, 0.5, 0.0], 1e-12)


def test_random_tables_and_configurations():
    rng = np.random.default_rng(151)
    for _ in range(10):
        table = [tuple(r) for r in np.column_stack([rng.uniform(-0.5, 0.5, 5), rng.uniform(-np.pi, np.pi, 5),
                                                    rng.uniform(-0.3, 0.3, 5), rng.uniform(-1, 1, 5)])]
        q = rng.uniform(-np.pi, np.pi, 5)
        close(fk_dh(table, q), _ref(table, q), 1e-12)
