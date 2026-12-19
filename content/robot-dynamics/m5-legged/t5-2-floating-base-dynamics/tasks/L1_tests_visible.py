def test_quadruped_four_feet():
    d = eom_dimensions(4, 3, 4)
    assert tuple(d["M"]) == (18, 18) and tuple(d["S"]) == (12, 18), d
