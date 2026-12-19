import numpy as np

_GAITS = {"trot": ((0.0, 0.5, 0.5, 0.0), 0.5), "pace": ((0.0, 0.5, 0.0, 0.5), 0.5),
          "bound": ((0.0, 0.0, 0.5, 0.5), 0.5), "walk": ((0.5, 0.0, 0.75, 0.25), 0.75)}


def gait_params(gait):
    """(offsets (4,), duty) for "trot", "pace", "bound" or "walk"."""
    if gait not in _GAITS:
        raise ValueError(f"unknown gait {gait!r}")
    off, duty = _GAITS[gait]
    return np.array(off), duty


def gait_table(gait, n):
    """(n, 4) array of 0/1 contact flags, legs LF, RF, LH, RH."""
    off, duty = gait_params(gait)
    phi = np.arange(n)[:, None] / n
    return (((phi + off[None, :]) % 1.0) < duty - 1e-12).astype(int)
