import numpy as np


def _ref_t31l1_box(m, a, b, c):
    return np.diag([m * (b * b + c * c) / 12, m * (a * a + c * c) / 12, m * (a * a + b * b) / 12])


def _ref_t31l1_cyl(m, r, h):
    side = m * (3 * r * r + h * h) / 12
    return np.diag([side, side, m * r * r / 2])


def test_rod_about_end_is_mL2_over_3():
    for m, L in [(1.0, 1.0), (2.0, 0.6), (0.35, 1.7), (5.0, 0.25)]:
        close(rod_end(m, L), m * L * L / 3, 1e-12)


def test_box_values():
    for m, a, b, c in [(1.0, 1.0, 2.0, 3.0), (3.2, 0.1, 0.4, 0.25), (0.5, 0.3, 0.3, 0.3)]:
        close(np.asarray(box_com(m, a, b, c), dtype=float), _ref_t31l1_box(m, a, b, c), 1e-12)


def test_cylinder_values():
    for m, r, h in [(1.0, 0.5, 2.0), (2.5, 0.05, 0.8), (0.7, 0.2, 0.1)]:
        close(np.asarray(cylinder_com(m, r, h), dtype=float), _ref_t31l1_cyl(m, r, h), 1e-12)


def test_thin_box_matches_rod_centre():
    # a very thin box along x behaves like a rod: I_y = I_z = m L^2 / 12
    m, L = 1.3, 0.9
    I = np.asarray(box_com(m, L, 1e-9, 1e-9), dtype=float)
    close([I[1, 1], I[2, 2]], [m * L * L / 12] * 2, 1e-12)
