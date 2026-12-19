def test_quadruped_quaternion():
    assert tuple(generalized_dims(4, 3, "quaternion")) == (19, 18)

def test_quadruped_euler():
    assert tuple(generalized_dims(4, 3, "euler")) == (18, 18)

def test_biped_and_hexapod():
    assert tuple(generalized_dims(2, 6)) == (19, 18)
    assert tuple(generalized_dims(6, 3)) == (25, 24)

def test_planar():
    assert tuple(generalized_dims(4, 2, "planar")) == (11, 11)
    assert tuple(generalized_dims(2, 2, "planar")) == (7, 7)

def test_unknown_base():
    try:
        generalized_dims(4, 3, "dh")
    except ValueError:
        return
    assert False, "expected ValueError for an unknown base type"
