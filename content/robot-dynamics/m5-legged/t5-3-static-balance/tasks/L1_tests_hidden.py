import numpy as np
TRI = [(0.3, 0.15, 0.0), (-0.3, 0.15, 0.0), (0.3, -0.15, 0.0)]

def test_inside_outside_3d():
    assert com_in_triangle((0.1, 0.05, 0.45), TRI)
    assert not com_in_triangle((-0.1, -0.1, 0.45), TRI)
    assert not com_in_triangle((0.5, 0.0, 0.4), TRI)

def test_on_edge():
    assert com_in_triangle((0.0, 0.15), TRI)
    close(stability_margin((0.0, 0.15), TRI), 0.0, 1e-12)

def test_orientation_independent():
    rev = TRI[::-1]
    for c in [(0.1, 0.05), (-0.1, -0.1), (0.29, 0.0)]:
        close(stability_margin(c, TRI), stability_margin(c, rev), 1e-12)

def test_margin_values():
    tri = [(0, 0), (1, 0), (0, 1)]
    close(stability_margin((0.2, 0.3), tri), 0.2, 1e-12)
    close(stability_margin((0.25, 0.25), tri), 0.25, 1e-12)
    close(stability_margin((0.6, 0.6), tri), -0.2 / np.sqrt(2), 1e-12)
    close(stability_margin((0.5, -0.1), tri), -0.1, 1e-12)
