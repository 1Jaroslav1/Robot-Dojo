TRI = [(0.3, 0.15), (-0.3, 0.15), (0.3, -0.15)]

def test_inside_and_outside():
    assert com_in_triangle((0.1, 0.05), TRI)
    assert not com_in_triangle((-0.1, -0.1), TRI)
