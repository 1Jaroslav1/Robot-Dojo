import numpy as np

_A2, _A3, _D5 = -0.425, -0.39225, 0.09465
_UR5T = [(0.089159, 0, np.pi / 2), (0, -0.425, 0), (0, -0.39225, 0), (0.10915, 0, np.pi / 2), (0.09465, 0, -np.pi / 2), (0.0823, 0, 0)]


def _t_jac(q):
    T = np.eye(4)
    F = [T]
    for i, (d, a, al) in enumerate(_UR5T):
        ct, st, ca, sa = np.cos(q[i]), np.sin(q[i]), np.cos(al), np.sin(al)
        T = T @ np.array([[ct, -st * ca, st * sa, a * ct], [st, ct * ca, -ct * sa, a * st], [0, sa, ca, d], [0, 0, 0, 1.0]])
        F.append(T)
    J = np.zeros((6, 6))
    for i in range(6):
        z = F[i][:3, 2]
        J[:3, i] = np.cross(z, F[-1][:3, 3] - F[i][:3, 3])
        J[3:, i] = z
    return J


def _t_same_set(got, want, tol=1e-4):
    got = [float(g) for g in got]
    assert len(got) == len(want), f"found {len(got)} singular angles {np.round(got, 4).tolist()}, expected {len(want)}"
    for w in want:
        assert any(abs((g - w + np.pi) % (2 * np.pi) - np.pi) < tol for g in got), f"missing singular angle {w:.4f}: got {np.round(got, 4).tolist()}"
    for g in got:
        assert -np.pi - 1e-9 <= g < np.pi + 1e-9, "angles must lie in [-pi, pi)"


def test_sigma_min_and_lost_direction():
    rng = np.random.default_rng(61)
    for _ in range(4):
        J = _t_jac(rng.uniform(-np.pi, np.pi, 6))
        assert abs(sigma_min(J) - np.linalg.svd(J, compute_uv=False)[-1]) < 1e-12
    J = _t_jac(np.array([0.3, -1.1, 0.0, -0.6, 1.2, 0.4]))  # elbow straight
    u = np.asarray(lost_direction(J), float)
    assert abs(np.linalg.norm(u) - 1) < 1e-9, "lost_direction must be a unit vector"
    assert np.linalg.norm(J.T @ u) < 1e-8, "the lost direction must satisfy J^T u = 0 at a singularity"


def _t_detfactor(q):
    # det J of the UR5 (classic DH) = a2 a3 s3 s5 (a2 c2 + a3 c23 + d5 s234)
    return np.sin(q[2]) * np.sin(q[4]) * (_A2 * np.cos(q[1]) + _A3 * np.cos(q[1] + q[2]) + _D5 * np.sin(q[1] + q[2] + q[3]))


def _t_roots(q, joint):
    """Reference: sign changes of det J along the scanned joint, refined by bisection."""
    def f(a):
        qq = np.array(q, float)
        qq[joint] = a
        return _t_detfactor(qq)
    grid = np.linspace(-np.pi, np.pi, 2001) + 0.00123  # offset so no root sits on a grid point
    vals = [f(a) for a in grid]
    roots = []
    for k in range(len(grid) - 1):
        if vals[k] == 0.0:
            roots.append(grid[k])
        elif vals[k] * vals[k + 1] < 0:
            lo, hi = grid[k], grid[k + 1]
            for _ in range(50):
                mid = 0.5 * (lo + hi)
                if f(lo) * f(mid) <= 0:
                    hi = mid
                else:
                    lo = mid
            roots.append(0.5 * (lo + hi))
    out = []
    for r in roots:
        r = (r + np.pi) % (2 * np.pi) - np.pi
        if all(abs((r - o + np.pi) % (2 * np.pi) - np.pi) > 1e-4 for o in out):
            out.append(r)
    return out


def _t_check_scan(q, joint, must_contain):
    got = find_singular_angles(q, joint)
    want = _t_roots(q, joint)
    for m in must_contain:
        assert any(abs((w - m + np.pi) % (2 * np.pi) - np.pi) < 1e-6 for w in want)
    _t_same_set(got, want)
    for x in got:
        qq = np.array(q, float)
        qq[joint] = x
        assert np.linalg.svd(_t_jac(qq), compute_uv=False)[-1] < 1e-5


def test_elbow_singularity_scan_joint_3():
    # contains the elbow singularities q3 = 0 and q3 = pi (plus any shoulder roots along the scan)
    _t_check_scan(np.array([0.4, -1.0, 1.0, -0.7, 1.1, 0.2]), 2, [0.0, -np.pi])


def test_wrist_singularity_scan_joint_5():
    _t_check_scan(np.array([-0.3, -1.3, 1.6, -0.4, 0.9, 0.5]), 4, [0.0, -np.pi])


def test_shoulder_singularity_scan_joint_2():
    # q3 and q5 away from 0 and pi: every root along q2 is a shoulder singularity
    q = np.array([0.2, 0.0, 0.6, -0.2, 1.0, 0.3])
    assert len(_t_roots(q, 1)) == 2
    _t_check_scan(q, 1, [])


def test_generic_scan_of_joint_1_has_no_singularity():
    q = np.array([0.0, -1.2, 1.4, -0.8, 1.0, 0.0])
    assert len(find_singular_angles(q, 0)) == 0, "joint 1 does not change the Jacobian's rank"
