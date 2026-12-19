"""Project 3 reference solution: 3-DoF planar arm simulator (vertical x-y plane, gravity -y).

links: list of dicts {"l", "m", "c", "I"} (length, mass, COM distance from the joint, inertia about COM).
payload: point mass at the tip of the last link. Joint angles are relative.
"""
import math
import numpy as np


# ---------------- model ----------------
def rnea(links, q, qd, qdd, g=9.81, payload=0.0):
    """Inverse dynamics tau = M qdd + b + g (planar RNEA, plain floats for speed)."""
    n = len(links)
    th = w = al = 0.0
    ax, ay = 0.0, g                       # base accelerates upward: gravity for free
    rec = []
    for i in range(n):
        L = links[i]
        th += q[i]; w += qd[i]; al += qdd[i]
        ex, ey = math.cos(th), math.sin(th)
        c, l = L["c"], L["l"]
        acx = ax - al * c * ey - w * w * c * ex
        acy = ay + al * c * ex - w * w * c * ey
        ax = ax - al * l * ey - w * w * l * ex      # next joint = link tip
        ay = ay + al * l * ex - w * w * l * ey
        rec.append((ex, ey, acx, acy, ax, ay, al))
    tau = [0.0] * n
    fx = fy = nm = 0.0
    for i in reversed(range(n)):
        L = links[i]; ex, ey, acx, acy, tx, ty, al = rec[i]
        m, c, l = L["m"], L["c"], L["l"]
        Fx, Fy = m * acx, m * acy
        if i == n - 1 and payload:
            px, py = payload * tx, payload * ty      # payload sits at the tip
        else:
            px = py = 0.0
        nm = (L["I"] * al + c * (ex * Fy - ey * Fx) + l * (ex * (fy + py) - ey * (fx + px)) + nm)
        fx, fy = Fx + fx + px, Fy + fy + py
        tau[i] = nm
    return np.array(tau)


def crba(links, q, payload=0.0):
    """Mass matrix by composite rigid bodies (planar)."""
    n = len(links); th = 0.0; o = [(0.0, 0.0)]; C = []
    for i in range(n):
        th += q[i]; ex, ey = math.cos(th), math.sin(th); ox, oy = o[-1]
        C.append((ox + links[i]["c"] * ex, oy + links[i]["c"] * ey))
        o.append((ox + links[i]["l"] * ex, oy + links[i]["l"] * ey))
    M = np.zeros((n, n))
    mC, cx, cy, IC = payload, o[n][0], o[n][1], 0.0      # composite starts as the payload
    for i in reversed(range(n)):
        m = links[i]["m"]; ccx, ccy = C[i]
        nx, ny = (mC * cx + m * ccx) / (mC + m), (mC * cy + m * ccy) / (mC + m)
        IC = (IC + mC * ((cx - nx) ** 2 + (cy - ny) ** 2) + links[i]["I"] + m * ((ccx - nx) ** 2 + (ccy - ny) ** 2))
        mC, cx, cy = mC + m, nx, ny
        for j in range(i + 1):
            # unit qdd_i spins the composite about joint i; project on joint j
            ox_i, oy_i = o[i]; ox_j, oy_j = o[j]
            dix, diy = cx - ox_i, cy - oy_i; djx, djy = cx - ox_j, cy - oy_j
            M[j, i] = M[i, j] = IC + mC * (dix * djx + diy * djy)
    return M


def energy(links, q, qd, payload=0.0, g=9.81):
    """Kinetic + potential energy, potential zero with every link hanging straight down."""
    M = crba(links, q, payload)
    th = 0.0; ox = oy = 0.0; U = 0.0; reach = sum(L["l"] for L in links)
    for i, L in enumerate(links):
        th += q[i]; ex, ey = math.cos(th), math.sin(th)
        U += L["m"] * g * (oy + L["c"] * ey + reach)
        ox, oy = ox + L["l"] * ex, oy + L["l"] * ey
    U += payload * g * (oy + reach)
    qd = np.asarray(qd, float)
    return 0.5 * qd @ M @ qd + U


# ---------------- simulator ----------------
def forward_dynamics(links, q, qd, tau, payload=0.0, g=9.81):
    h = rnea(links, q, qd, [0.0] * len(links), g, payload)
    return np.linalg.solve(crba(links, q, payload), np.asarray(tau, float) - h)


def semi_implicit_step(links, q, qd, tau, dt, payload=0.0, g=9.81):
    qd_new = np.asarray(qd, float) + dt * forward_dynamics(links, q, qd, tau, payload, g)
    return np.asarray(q, float) + dt * qd_new, qd_new


def simulate(links, q0, qd0, dt, T, payload=0.0, g=9.81):
    """No actuation. Returns (t, Q, QD) with Q, QD of shape (N + 1, n)."""
    N = int(round(T / dt)); n = len(links)
    Q = np.zeros((N + 1, n)); QD = np.zeros((N + 1, n))
    q = np.asarray(q0, float); qd = np.asarray(qd0, float); Q[0], QD[0] = q, qd
    tau = np.zeros(n)
    for k in range(N):
        q, qd = semi_implicit_step(links, q, qd, tau, dt, payload, g)
        Q[k + 1], QD[k + 1] = q, qd
    return np.arange(N + 1) * dt, Q, QD
