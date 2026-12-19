import numpy as np

_h = np.pi / 2


def test_rz_90_maps_x_to_y():
    close(np.asarray(rot_z(_h), float) @ [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], 1e-12)


def test_rx_90_maps_y_to_z():
    close(np.asarray(rot_x(_h), float) @ [0.0, 1.0, 0.0], [0.0, 0.0, 1.0], 1e-12)


def test_ry_90_maps_z_to_x():
    # right-hand rule about y turns z towards x; a sign slip in rot_y fails here
    close(np.asarray(rot_y(_h), float) @ [0.0, 0.0, 1.0], [1.0, 0.0, 0.0], 1e-12)


def test_exact_entries():
    a = 0.3
    c, s = np.cos(a), np.sin(a)
    close(rot_x(a), [[1, 0, 0], [0, c, -s], [0, s, c]], 1e-12)
    close(rot_y(a), [[c, 0, s], [0, 1, 0], [-s, 0, c]], 1e-12)
    close(rot_z(a), [[c, -s, 0], [s, c, 0], [0, 0, 1]], 1e-12)


def test_radians_not_degrees():
    close(np.asarray(rot_z(np.pi), float) @ [1.0, 0.0, 0.0], [-1.0, 0.0, 0.0], 1e-12)
    close(rot_x(2 * np.pi), np.eye(3), 1e-12)


def test_orthonormal_and_proper_on_random_angles():
    rng = np.random.default_rng(11)
    for a in rng.uniform(-np.pi, np.pi, 30):
        for f in (rot_x, rot_y, rot_z):
            C = np.asarray(f(a), float)
            close(C.T @ C, np.eye(3), 1e-12)
            close(np.linalg.det(C), 1.0, 1e-12)


def test_composition_adds_angles():
    rng = np.random.default_rng(12)
    a, b = rng.uniform(-np.pi, np.pi, 2)
    for f in (rot_x, rot_y, rot_z):
        close(np.asarray(f(a), float) @ np.asarray(f(b), float), f(a + b), 1e-12)
        close(np.asarray(f(-a), float), np.asarray(f(a), float).T, 1e-12)
