"""Independent reference values for rd-core dyn tests (Euler-Lagrange via sympy).

Run:  python gen_lagrange.py   (writes lagrange.json next to this file)

Models mirror the presets in src/dyn/model.ts but are derived here from scratch:
  planar2R  - point masses at link ends, q from +x, gravity -y
  planar3R  - uniform rods (COM mid-link, I = m l^2/12 about z), gravity -y
  cartPole  - cart x, pole angle from upright (+y), CCW positive, point mass at l, gravity -y
  spatial3  - joint1 about z, joints 2/3 about y, rods, z up, gravity -z
For each model: random (q, qd, qdd) with tau = M qdd + h, M and h = b + g.
"""
import json, os
import numpy as np
import sympy as sp

G = 9.81
rng = np.random.default_rng(20261213)


def lagrange(q, qd, T, V):
    n = len(q)
    Msym = sp.Matrix(n, n, lambda i, j: sp.diff(T, qd[i], qd[j]))
    h = []
    for i in range(n):
        dTdqd = sp.diff(T, qd[i])
        term = sum(sp.diff(dTdqd, q[j]) * qd[j] for j in range(n))
        h.append(term - sp.diff(T, q[i]) + sp.diff(V, q[i]))
    fM = sp.lambdify([q, qd], Msym, "numpy")
    fh = sp.lambdify([q, qd], sp.Matrix(h), "numpy")
    return fM, fh


def samples(fM, fh, n, count=8, scale=1.5):
    out = []
    for _ in range(count):
        q = rng.uniform(-np.pi, np.pi, n)
        qd = rng.uniform(-scale, scale, n)
        qdd = rng.uniform(-scale, scale, n)
        M = np.array(fM(q, qd), dtype=float)
        h = np.array(fh(q, qd), dtype=float).reshape(-1)
        tau = M @ qdd + h
        out.append(dict(q=q.tolist(), qd=qd.tolist(), qdd=qdd.tolist(), M=M.tolist(), h=h.tolist(), tau=tau.tolist()))
    return out


def rot_z(a):
    return sp.Matrix([[sp.cos(a), -sp.sin(a), 0], [sp.sin(a), sp.cos(a), 0], [0, 0, 1]])


def rot_y(a):
    return sp.Matrix([[sp.cos(a), 0, sp.sin(a)], [0, 1, 0], [-sp.sin(a), 0, sp.cos(a)]])


def planar2R(m1, m2, l1, l2):
    q = sp.symbols("q1 q2")
    qd = sp.symbols("qd1 qd2")
    p1 = sp.Matrix([l1 * sp.cos(q[0]), l1 * sp.sin(q[0])])
    p2 = p1 + sp.Matrix([l2 * sp.cos(q[0] + q[1]), l2 * sp.sin(q[0] + q[1])])
    v1 = p1.jacobian(q) * sp.Matrix(qd)
    v2 = p2.jacobian(q) * sp.Matrix(qd)
    T = sp.Rational(1, 2) * (m1 * v1.dot(v1) + m2 * v2.dot(v2))
    V = G * (m1 * p1[1] + m2 * p2[1])
    return lagrange(q, qd, T, V)


def planar3R(ms, ls):
    q = sp.symbols("q1:4")
    qd = sp.symbols("qd1:4")
    T = 0
    V = 0
    base = sp.Matrix([0, 0])
    ang = 0
    angd = 0
    for i in range(3):
        ang = ang + q[i]
        angd = angd + qd[i]
        c = base + sp.Matrix([ls[i] / 2 * sp.cos(ang), ls[i] / 2 * sp.sin(ang)])
        vc = c.jacobian(q) * sp.Matrix(qd)
        T += sp.Rational(1, 2) * ms[i] * vc.dot(vc) + sp.Rational(1, 2) * (ms[i] * ls[i] ** 2 / 12) * angd ** 2
        V += G * ms[i] * c[1]
        base = base + sp.Matrix([ls[i] * sp.cos(ang), ls[i] * sp.sin(ang)])
    return lagrange(q, qd, T, V)


def cartPole(mc, mp, l):
    q = sp.symbols("x th")
    qd = sp.symbols("xd thd")
    pc = sp.Matrix([q[0], 0])
    pp = sp.Matrix([q[0] - l * sp.sin(q[1]), l * sp.cos(q[1])])
    vc = pc.jacobian(q) * sp.Matrix(qd)
    vp = pp.jacobian(q) * sp.Matrix(qd)
    T = sp.Rational(1, 2) * (mc * vc.dot(vc) + mp * vp.dot(vp))
    V = G * mp * pp[1]
    return lagrange(q, qd, T, V)


def spatial3(h0, l2, l3, m1, m2, m3):
    q = sp.symbols("q1:4")
    qd = sp.symbols("qd1:4")
    R1 = rot_z(q[0])
    R2 = R1 * rot_y(q[1])
    R3 = R2 * rot_y(q[2])
    p2 = sp.Matrix([0, 0, h0])
    p3 = p2 + R2 * sp.Matrix([l2, 0, 0])
    c1 = sp.Matrix([0, 0, h0 / 2])
    c2 = p2 + R2 * sp.Matrix([l2 / 2, 0, 0])
    c3 = p3 + R3 * sp.Matrix([l3 / 2, 0, 0])
    ez = sp.Matrix([0, 0, 1])
    ey = sp.Matrix([0, 1, 0])
    w1 = ez * qd[0]
    w2 = w1 + R1 * ey * qd[1]
    w3 = w2 + R2 * ey * qd[2]
    I1 = sp.diag(m1 * h0 ** 2 / 12, m1 * h0 ** 2 / 12, 0)
    I2 = sp.diag(0, m2 * l2 ** 2 / 12, m2 * l2 ** 2 / 12)
    I3 = sp.diag(0, m3 * l3 ** 2 / 12, m3 * l3 ** 2 / 12)
    T = 0
    V = 0
    for m, c, w, R, I in [(m1, c1, w1, R1, I1), (m2, c2, w2, R2, I2), (m3, c3, w3, R3, I3)]:
        vc = c.jacobian(q) * sp.Matrix(qd)
        T += sp.Rational(1, 2) * m * vc.dot(vc) + sp.Rational(1, 2) * (w.T * R * I * R.T * w)[0, 0]
        V += G * m * c[2]
    return lagrange(q, qd, sp.simplify(T), V)


def main():
    out = {}
    p2 = dict(m1=1.3, m2=0.7, l1=0.9, l2=0.6)
    out["planar2R"] = dict(params=p2, samples=samples(*planar2R(**p2), 2))
    p3 = dict(masses=[1.0, 1.0, 0.5], lengths=[0.5, 0.4, 0.3])
    out["planar3R"] = dict(params=p3, samples=samples(*planar3R(p3["masses"], p3["lengths"]), 3))
    pc = dict(mc=1.0, mp=0.1, l=0.5)
    out["cartPole"] = dict(params=pc, samples=samples(*cartPole(**pc), 2))
    ps = dict(h0=0.3, l2=0.4, l3=0.35, m1=2.0, m2=1.5, m3=1.0)
    out["spatial3"] = dict(params=ps, samples=samples(*spatial3(**ps), 3))
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lagrange.json")
    with open(path, "w") as f:
        json.dump(out, f, indent=1)
    print("wrote", path)


if __name__ == "__main__":
    main()
