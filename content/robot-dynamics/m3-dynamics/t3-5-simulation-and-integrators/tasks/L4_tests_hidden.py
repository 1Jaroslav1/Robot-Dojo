import numpy as np

_R35L4_P = dict(m=0.5, r=0.05, k=2e4)
_R35L4_CACHE = {}


def _r35l4_run(c):
    if c not in _R35L4_CACHE:
        Y, V = simulate_ball(1.0, 0.0, 5e-4, 4000, c=c, **_R35L4_P)
        _R35L4_CACHE[c] = (np.asarray(Y, float), np.asarray(V, float))
    return _R35L4_CACHE[c]


def _r35l4_apexes(Y, V):
    idx = np.where((V[:-1] > 0) & (V[1:] <= 0))[0]
    return Y[idx + 1]


def test_contact_force_values():
    close(contact_force(0.03, -2.0, 0.05, 1e4, 10.0), 1e4 * 0.02 + 20.0, 1e-9)
    close(contact_force(0.049, 5.0, 0.05, 1e4, 10.0), 0.0, 1e-12)        # would pull: clamped
    close(contact_force(0.05, -3.0, 0.05, 1e4, 10.0), 0.0, 1e-12)        # just touching


def test_elastic_bounce_returns_to_drop_height():
    Y, V = _r35l4_run(0.0)
    assert Y.shape == (4001,)
    ap = _r35l4_apexes(Y, V)
    assert len(ap) >= 2, f"expected at least 2 bounces, got {len(ap)}"
    assert np.all(np.abs(ap - 1.0) < 0.03), f"apex heights {np.round(ap, 3).tolist()}"


def test_penetration_small():
    Y, V = _r35l4_run(0.0)
    assert _R35L4_P["r"] - Y.min() < 0.03, f"penetration {_R35L4_P['r'] - Y.min():.4f} m"
    assert Y.min() < _R35L4_P["r"], "the ball should touch the ground"


def test_damped_bounces_decay():
    Y, V = _r35l4_run(20.0)
    ap = _r35l4_apexes(Y, V)
    assert len(ap) >= 2, f"expected at least 2 bounces, got {len(ap)}"
    assert np.all(np.diff(ap) < 0), f"apexes must decrease: {np.round(ap, 3).tolist()}"
    assert ap[0] < 0.95, f"damping should lose energy, first apex {ap[0]:.3f}"
