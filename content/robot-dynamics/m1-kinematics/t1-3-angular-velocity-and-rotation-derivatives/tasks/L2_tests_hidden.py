import numpy as np


def _skew(w):
    return np.array([[0.0, -w[2], w[1]], [w[2], 0.0, -w[0]], [-w[1], w[0], 0.0]])


def _qmul(p, q):
    pw, pv = p[0], np.asarray(p[1:], float)
    qw, qv = q[0], np.asarray(q[1:], float)
    return np.concatenate([[pw * qw - pv @ qv], pw * qv + qw * pv + np.cross(pv, qv)])


def _rand_rot(rng):
    Q, R = np.linalg.qr(rng.normal(size=(3, 3)))
    Q = Q @ np.diag(np.sign(np.diag(R)))
    if np.linalg.det(Q) < 0:
        Q[:, 0] *= -1
    return Q


_W = np.array([0.3, -0.5, 1.0])


def test_single_steps_body_frame():
    rng = np.random.default_rng(101)
    C = _rand_rot(rng)
    w = rng.normal(size=3)
    close(step_rotmat(C, w, 0.02), C + 0.02 * C @ _skew(w), 1e-12)
    q = rng.normal(size=4)
    q /= np.linalg.norm(q)
    close(step_quat(q, w, 0.02), q + 0.01 * _qmul(q, np.concatenate([[0.0], w])), 1e-12)


def test_reorthonormalize():
    rng = np.random.default_rng(102)
    R = _rand_rot(rng)
    close(reorthonormalize(R), R, 1e-12)
    M = R + 0.01 * rng.normal(size=(3, 3))
    P = np.asarray(reorthonormalize(M), float)
    close(P.T @ P, np.eye(3), 1e-12)
    close(np.linalg.det(P), 1.0, 1e-12)
    U, _, Vt = np.linalg.svd(M)
    close(P, U @ Vt, 1e-12)


def _ref(w, dt, T):
    n = int(round(T / dt))
    C, q = np.eye(3), np.array([1.0, 0, 0, 0])
    S = _skew(w)
    wq = np.concatenate([[0.0], w])
    orth, norm = [0.0], [0.0]
    for _ in range(n):
        C = C + dt * C @ S
        q = q + 0.5 * dt * _qmul(q, wq)
        orth.append(np.linalg.norm(C.T @ C - np.eye(3)))
        norm.append(abs(np.linalg.norm(q) - 1))
    return np.array(orth), np.array(norm)


def test_histories_match_reference():
    global __viz__
    orth, norm = drift_histories(_W, 0.01, 10.0)
    orth, norm = np.asarray(orth, float), np.asarray(norm, float)
    ro, rn = _ref(_W, 0.01, 10.0)
    close(orth.shape, ro.shape, 0)
    close(norm.shape, rn.shape, 0)
    __viz__ = {"t": (np.arange(len(orth)) * 0.01).tolist(), "orthogonality_error": orth.tolist(),
               "quaternion_norm_error": norm.tolist()}
    close(orth / max(ro[-1], 1e-300), ro / ro[-1], 1e-9)
    close(norm / max(rn[-1], 1e-300), rn / rn[-1], 1e-9)
    assert ro[-1] > 1e-3 and rn[-1] > 1e-3, "drift should be visible after 10 s"


def test_quaternion_norm_closed_form():
    dt, n = 0.05, 200
    _, norm = drift_histories(_W, dt, n * dt)
    expected = (1 + dt ** 2 * (_W @ _W) / 4) ** (np.arange(n + 1) / 2) - 1
    close(norm, expected, 1e-9)
