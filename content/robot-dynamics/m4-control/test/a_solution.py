import math


def ctc_gains(omega_n, zeta):
    return omega_n ** 2, 2.0 * zeta * omega_n


def gains_for_settling(t_s, band=0.02):
    # solve (1 + x) e^-x = band for x = wn t_s (Newton; the function is decreasing for x > 0)
    x = 5.0
    for _ in range(50):
        f = (1 + x) * math.exp(-x) - band
        df = -x * math.exp(-x)
        x -= f / df
    wn = x / t_s
    return ctc_gains(wn, 1.0)
