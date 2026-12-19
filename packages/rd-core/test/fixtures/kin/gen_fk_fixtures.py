"""Generate independent FK reference fixtures for rd-core kinematics tests.

Built with sympy (symbolic DH products, symbolic differentiation for the position
Jacobian) and evaluated in numpy, so it shares no code with the TypeScript core.

Run:  python gen_fk_fixtures.py   (writes ur5_fk.json and panda_fk.json next to it)
"""
import json
import os

import numpy as np
import sympy as sp

HERE = os.path.dirname(os.path.abspath(__file__))
pi = sp.pi


def dh_classic(a, alpha, d, theta):
    """Rz(theta) Tz(d) Tx(a) Rx(alpha)."""
    ct, st, ca, sa = sp.cos(theta), sp.sin(theta), sp.cos(alpha), sp.sin(alpha)
    return sp.Matrix([
        [ct, -st * ca, st * sa, a * ct],
        [st, ct * ca, -ct * sa, a * st],
        [0, sa, ca, d],
        [0, 0, 0, 1],
    ])


def dh_modified(a_prev, alpha_prev, d, theta):
    """Rx(alpha_{i-1}) Tx(a_{i-1}) Rz(theta) Tz(d) (Craig)."""
    ct, st, ca, sa = sp.cos(theta), sp.sin(theta), sp.cos(alpha_prev), sp.sin(alpha_prev)
    return sp.Matrix([
        [ct, -st, 0, a_prev],
        [st * ca, ct * ca, -sa, -sa * d],
        [st * sa, ct * sa, ca, ca * d],
        [0, 0, 0, 1],
    ])


def build(kind):
    if kind == "ur5":
        q = sp.symbols("q1:7")
        a = [0, sp.Rational("-0.425"), sp.Rational("-0.39225"), 0, 0, 0]
        d = [sp.Rational("0.089159"), 0, 0, sp.Rational("0.10915"), sp.Rational("0.09465"), sp.Rational("0.0823")]
        alpha = [pi / 2, 0, 0, pi / 2, -pi / 2, 0]
        T = sp.eye(4)
        for i in range(6):
            T = T * dh_classic(a[i], alpha[i], d[i], q[i])
        lo, hi = [-np.pi] * 6, [np.pi] * 6
    else:
        q = sp.symbols("q1:8")
        a = [0, 0, 0, sp.Rational("0.0825"), sp.Rational("-0.0825"), 0, sp.Rational("0.088")]
        d = [sp.Rational("0.333"), 0, sp.Rational("0.316"), 0, sp.Rational("0.384"), 0, 0]
        alpha = [0, -pi / 2, pi / 2, pi / 2, -pi / 2, pi / 2, pi / 2]
        T = sp.eye(4)
        for i in range(7):
            T = T * dh_modified(a[i], alpha[i], d[i], q[i])
        flange = sp.eye(4)
        flange[2, 3] = sp.Rational("0.107")
        T = T * flange
        lo = [-2.8973, -1.7628, -2.8973, -3.0718, -2.8973, -0.0175, -2.8973]
        hi = [2.8973, 1.7628, 2.8973, -0.0698, 2.8973, 3.7525, 2.8973]
    p = T[:3, 3]
    Jp = p.jacobian(sp.Matrix(q))
    return q, sp.lambdify(q, T, "numpy"), sp.lambdify(q, Jp, "numpy"), lo, hi


def main():
    rng = np.random.default_rng(20261213)
    for kind, n_cases in (("ur5", 20), ("panda", 20)):
        q_syms, fT, fJ, lo, hi = build(kind)
        cases = []
        for _ in range(n_cases):
            qv = rng.uniform(lo, hi)
            T = np.array(fT(*qv), dtype=float)
            Jp = np.array(fJ(*qv), dtype=float)
            cases.append({"q": qv.tolist(), "T": T.tolist(), "Jp": Jp.tolist()})
        out = {
            "robot": kind,
            "generator": "gen_fk_fixtures.py (sympy %s, numpy %s)" % (sp.__version__, np.__version__),
            "convention": "classic DH" if kind == "ur5" else "modified DH + flange Tz(0.107)",
            "cases": cases,
        }
        with open(os.path.join(HERE, "%s_fk.json" % kind), "w") as fh:
            json.dump(out, fh, indent=1)
        print(kind, len(cases), "cases")


if __name__ == "__main__":
    main()
