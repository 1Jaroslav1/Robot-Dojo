import math
import numpy as np


def test_wn_zeta_specs():
    for wn, z in [(10.0, 1.0), (15.0, 0.7), (8.0, 1.0)]:
        close(ctc_gains(wn, z), [wn * wn, 2 * z * wn], 1e-9)


def test_settling_spec():
    # 2 % band reached at x = wn t_s = 5.8335
    for ts in [0.3, 0.5, 1.0]:
        Kp, Kd = gains_for_settling(ts)
        wn = math.sqrt(Kp)
        close(Kd, 2 * wn, 1e-6)
        close((1 + wn * ts) * math.exp(-wn * ts), 0.02, 1e-6)
    Kp, Kd = gains_for_settling(0.3)
    close([Kp, Kd], [378.12, 38.890], 0.05)
