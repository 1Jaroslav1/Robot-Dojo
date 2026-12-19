import numpy as np


def test_single_link_free_fall():
    # horizontal uniform rod released from rest: qdd = -m g c / (I + m c^2)
    links = [{"l": 1.0, "m": 1.0, "c": 0.5, "I": 1.0 / 12}]
    close(aba_planar(links, [0.0], [0.0], [0.0]), [-9.81 * 0.5 / (1.0 / 3)], 1e-12)
