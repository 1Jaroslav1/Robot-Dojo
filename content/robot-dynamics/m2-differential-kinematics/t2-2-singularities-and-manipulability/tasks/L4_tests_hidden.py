import numpy as np

_L1, _L2, _LEN = 1.0, 0.7, 0.6


def _t_minw(cx, cy, n=41):
    xs = cx[..., None] + np.linspace(-_LEN / 2, _LEN / 2, n)
    r2 = xs ** 2 + cy[..., None] ** 2
    c2 = (r2 - _L1 ** 2 - _L2 ** 2) / (2 * _L1 * _L2)
    w = np.where(np.abs(c2) <= 1, _L1 * _L2 * np.sqrt(np.clip(1 - c2 ** 2, 0, None)), 0.0)
    return w.min(axis=-1)


_g = np.arange(-1.7, 1.7001, 0.02)
_CX, _CY = np.meshgrid(_g, _g)
_BEST = float(_t_minw(_CX, _CY).max())


def test_min_manipulability_values():
    for c in [(0.5, 0.8), (1.2, 0.0), (0.0, 0.3), (-0.9, -0.9), (3.0, 0.0)]:
        ref = float(_t_minw(np.array(c[0]), np.array(c[1])))
        assert abs(min_manipulability(c, _LEN, _L1, _L2) - ref) < 1e-9, f"centre {c}: expected {ref:.6f}"


def test_unreachable_counts_as_zero():
    assert min_manipulability((0.0, 0.0), _LEN, _L1, _L2) == 0.0, "points closer than |l1 - l2| are unreachable"


def test_best_center_is_near_optimal():
    cx, cy = best_center(_LEN, _L1, _L2)
    v = min_manipulability((cx, cy), _LEN, _L1, _L2)
    assert abs(v - float(_t_minw(np.array(cx), np.array(cy)))) < 1e-9
    assert v >= 0.98 * _BEST, f"worst-case w = {v:.4f}, the grid optimum is {_BEST:.4f}"


try:
    _c = best_center(_LEN, _L1, _L2)
    _P = np.asarray(path_points(_c, _LEN, 41))
    _r2 = np.sum(_P ** 2, axis=1)
    _c2 = (_r2 - _L1 ** 2 - _L2 ** 2) / (2 * _L1 * _L2)
    __viz__ = {"x": [float(v) for v in _P[:, 0]], "w_along_path": [float(v) for v in _L1 * _L2 * np.sqrt(np.clip(1 - _c2 ** 2, 0, None))]}
except Exception:
    __viz__ = {}
