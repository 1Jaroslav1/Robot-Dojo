import numpy as np
FEET = np.array([[0.3, 0.15, 0], [0.3, -0.15, 0], [-0.3, 0.15, 0], [-0.3, -0.15, 0]])

def _A(feet, com):
    P = np.asarray(feet, float)[:, :2]; c = np.asarray(com, float)[:2]
    return np.vstack([np.ones(len(P)), P[:, 1] - c[1], P[:, 0] - c[0]])

def test_symmetric_heavy():
    close(distribute_weight(FEET, (0, 0, 0.45), 30.0), [30 * 9.81 / 4] * 4, 1e-9)

def test_balance_and_min_norm():
    rng = np.random.default_rng(532)
    for _ in range(4):
        feet = FEET + rng.normal(size=(4, 3)) * [0.05, 0.03, 0]
        com = rng.normal(size=3) * [0.05, 0.03, 0] + [0, 0, 0.4]
        f = np.asarray(distribute_weight(feet, com, 20.0), float)
        A = _A(feet, com)
        close(A @ f, [20 * 9.81, 0, 0], 1e-8)
        lam = np.linalg.lstsq(A.T, f, rcond=None)[0]
        close(A.T @ lam, f, 1e-8)

def test_forward_com_loads_front():
    f = np.asarray(distribute_weight(FEET, (0.1, 0, 0.45), 10.0), float)
    assert f[0] > f[2] and f[1] > f[3], f"front feet should carry more: {f.tolist()}"
    close(f[0] - f[2], 10 * 9.81 * 0.1 / 0.6, 1e-9)
