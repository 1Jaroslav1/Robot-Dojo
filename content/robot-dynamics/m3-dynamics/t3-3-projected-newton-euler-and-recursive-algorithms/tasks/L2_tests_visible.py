import numpy as np


def test_single_link_static():
    links = [{"l": 1.0, "m": 2.0, "c": 0.5, "I": 0.0}]
    # horizontal link at rest: tau = m g c
    close(rnea_planar(links, [0.0], [0.0], [0.0]), [2.0 * 9.81 * 0.5], 1e-12)
