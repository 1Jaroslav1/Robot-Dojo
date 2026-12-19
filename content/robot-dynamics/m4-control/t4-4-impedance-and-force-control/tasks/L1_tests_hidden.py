import numpy as np


def test_lesson_example():
    close(contact_force(500.0, 5000.0, 0.022), [10.0, 0.002], 1e-9)


def test_series_springs():
    for kr, ke, d in [(1000.0, 1000.0, 0.01), (200.0, 1e5, 0.05), (3000.0, 2e4, 0.004)]:
        F, p = contact_force(kr, ke, d)
        k = kr * ke / (kr + ke)
        close([F, p], [k * d, k * d / ke], 1e-9)
        close(kr * (d - p), ke * p, 1e-9)     # force balance at equilibrium


def test_rigid_wall_limit():
    F, p = contact_force(800.0, 1e12, 0.0125)
    close(F, 10.0, 1e-6)
    assert p < 1e-9
