def _t(d):
    return {k: tuple(v) for k, v in d.items()}

def test_quadruped_four_feet():
    assert _t(eom_dimensions(4, 3, 4)) == {"q": (19,), "u": (18,), "M": (18, 18), "b": (18,), "g": (18,),
                                          "S": (12, 18), "tau": (12,), "Jc": (12, 18), "lambda": (12,)}

def test_quadruped_trot_and_flight():
    d = _t(eom_dimensions(4, 3, 2))
    assert d["Jc"] == (6, 18) and d["lambda"] == (6,), d
    d = _t(eom_dimensions(4, 3, 0))
    assert d["Jc"] == (0, 18) and d["lambda"] == (0,), d

def test_biped_flat_feet():
    d = _t(eom_dimensions(2, 6, 2, contact_dim=6))
    assert d["u"] == (18,) and d["q"] == (19,) and d["S"] == (12, 18) and d["Jc"] == (12, 18), d
