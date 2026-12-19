def ctc_gains(omega_n, zeta):
    """Return (Kp, Kd) for e'' + Kd e' + Kp e = 0."""
    # TODO
    return 0.0, 0.0


def gains_for_settling(t_s, band=0.02):
    """Critically damped computed-torque gains (Kp, Kd) such that a step error
    first stays inside +-band of its initial size after t_s seconds:
    (1 + wn t_s) exp(-wn t_s) = band."""
    # TODO
    return 0.0, 0.0
