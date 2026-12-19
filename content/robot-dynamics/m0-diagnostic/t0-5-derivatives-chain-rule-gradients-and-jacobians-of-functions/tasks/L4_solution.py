import numpy as np


class Dual:
    """Dual number val + der * eps with eps**2 = 0."""

    __array_ufunc__ = None  # let numpy scalars defer to our reflected operators

    def __init__(self, val, der=0.0):
        self.val = float(val)
        self.der = float(der)

    @staticmethod
    def _lift(o):
        return o if isinstance(o, Dual) else Dual(o, 0.0)

    def __add__(self, o):
        o = Dual._lift(o)
        return Dual(self.val + o.val, self.der + o.der)

    __radd__ = __add__

    def __sub__(self, o):
        o = Dual._lift(o)
        return Dual(self.val - o.val, self.der - o.der)

    def __rsub__(self, o):
        return Dual._lift(o) - self

    def __mul__(self, o):
        o = Dual._lift(o)
        return Dual(self.val * o.val, self.der * o.val + self.val * o.der)

    __rmul__ = __mul__

    def __truediv__(self, o):
        o = Dual._lift(o)
        return Dual(self.val / o.val, (self.der * o.val - self.val * o.der) / (o.val * o.val))

    def __rtruediv__(self, o):
        return Dual._lift(o) / self

    def __neg__(self):
        return Dual(-self.val, -self.der)

    def __repr__(self):
        return f"Dual({self.val}, {self.der})"


def sin(x):
    if isinstance(x, Dual):
        return Dual(np.sin(x.val), np.cos(x.val) * x.der)
    return np.sin(x)


def cos(x):
    if isinstance(x, Dual):
        return Dual(np.cos(x.val), -np.sin(x.val) * x.der)
    return np.cos(x)


def exp(x):
    if isinstance(x, Dual):
        e = np.exp(x.val)
        return Dual(e, e * x.der)
    return np.exp(x)


def jacobian_ad(f, x):
    """Forward-mode AD Jacobian: one pass per input, seeding der = 1 on that input."""
    x = np.asarray(x, dtype=float).ravel()
    n = x.size
    cols = []
    for j in range(n):
        xs = [Dual(x[i], 1.0 if i == j else 0.0) for i in range(n)]
        out = f(xs)
        cols.append([o.der if isinstance(o, Dual) else 0.0 for o in out])
    return np.array(cols, dtype=float).T


def fk_2r(q, l1=1.0, l2=1.0):
    """[x, y] of a planar 2R arm, written with the sin/cos above so it works on Dual numbers."""
    return [l1 * cos(q[0]) + l2 * cos(q[0] + q[1]), l1 * sin(q[0]) + l2 * sin(q[0] + q[1])]
