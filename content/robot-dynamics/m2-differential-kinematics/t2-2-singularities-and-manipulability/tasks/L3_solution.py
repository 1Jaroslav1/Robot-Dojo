import numpy as np

UR5_D = [0.089159, 0.0, 0.0, 0.10915, 0.09465, 0.0823]
UR5_A = [0.0, -0.425, -0.39225, 0.0, 0.0, 0.0]
UR5_ALPHA = [np.pi / 2, 0.0, 0.0, np.pi / 2, -np.pi / 2, 0.0]


def ur5_frames(q):
    T = np.eye(4)
    F = [T]
    for i in range(6):
        ct, st = np.cos(q[i]), np.sin(q[i])
        ca, sa = np.cos(UR5_ALPHA[i]), np.sin(UR5_ALPHA[i])
        T = T @ np.array([[ct, -st * ca, st * sa, UR5_A[i] * ct],
                          [st, ct * ca, -ct * sa, UR5_A[i] * st],
                          [0.0, sa, ca, UR5_D[i]],
                          [0.0, 0.0, 0.0, 1.0]])
        F.append(T)
    return F


def ur5_jacobian(q):
    """6x6 geometric Jacobian [J_P; J_R] in the base frame (given)."""
    F = ur5_frames(q)
    J = np.zeros((6, 6))
    for i in range(6):
        z = F[i][:3, 2]
        J[:3, i] = np.cross(z, F[-1][:3, 3] - F[i][:3, 3])
        J[3:, i] = z
    return J


def sigma_min(J):
    return float(np.linalg.svd(J, compute_uv=False)[-1])


def lost_direction(J):
    U, S, Vt = np.linalg.svd(J)
    return U[:, -1]


def _smin_at(q, joint, a):
    qq = np.array(q, float)
    qq[joint] = a
    return sigma_min(ur5_jacobian(qq))


def find_singular_angles(q, joint, n=720, tol=1e-6):
    grid = np.linspace(-np.pi, np.pi, n, endpoint=False)
    s = np.array([_smin_at(q, joint, a) for a in grid])
    step = grid[1] - grid[0]
    found = []
    g = (np.sqrt(5) - 1) / 2
    for k in range(n):
        if s[k] < 0.05 and s[k] < s[k - 1] and s[k] <= s[(k + 1) % n]:
            a, b = grid[k] - step, grid[k] + step
            c, d = b - g * (b - a), a + g * (b - a)
            fc, fd = _smin_at(q, joint, c), _smin_at(q, joint, d)
            for _ in range(40):
                if fc < fd:
                    b, d, fd = d, c, fc
                    c = b - g * (b - a)
                    fc = _smin_at(q, joint, c)
                else:
                    a, c, fc = c, d, fd
                    d = a + g * (b - a)
                    fd = _smin_at(q, joint, d)
            x = 0.5 * (a + b)
            if _smin_at(q, joint, x) < tol:
                x = (x + np.pi) % (2 * np.pi) - np.pi
                if all(abs((x - y + np.pi) % (2 * np.pi) - np.pi) > 1e-4 for y in found):
                    found.append(x)
    return sorted(found)
