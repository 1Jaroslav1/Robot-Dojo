import numpy as np


def test_no_force_in_the_air():
    close(contact_force(0.5, -1.0, 0.05, 1e4, 10.0), 0.0, 1e-12)


def test_spring_force_at_rest():
    close(contact_force(0.04, 0.0, 0.05, 1e4, 10.0), 100.0, 1e-9)
