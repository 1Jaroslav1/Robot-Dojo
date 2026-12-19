def eom_dimensions(n_legs=4, joints_per_leg=3, n_contacts=4, contact_dim=3):
    """Shapes of q, u, M, b, g, S, tau, Jc, lambda for a floating-base robot."""
    nj = n_legs * joints_per_leg
    nq, nu, nc = 7 + nj, 6 + nj, n_contacts * contact_dim
    return {"q": (nq,), "u": (nu,), "M": (nu, nu), "b": (nu,), "g": (nu,), "S": (nj, nu),
            "tau": (nj,), "Jc": (nc, nu), "lambda": (nc,)}
