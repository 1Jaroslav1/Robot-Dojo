import numpy as np


def test_point_to_z_axis():
    close(point_line_distance([3, 4, 7], [0, 0, 0], [0, 0, 2]), 5.0, 1e-12)


def test_z_axis_and_shifted_y_line():
    dist, p1, p2 = line_line_closest([0, 0, 0], [0, 0, 1], [1, 0, 5], [0, 1, 0])
    close(dist, 1.0, 1e-12)
    close(p1, [0, 0, 5], 1e-12)
    close(p2, [1, 0, 5], 1e-12)
