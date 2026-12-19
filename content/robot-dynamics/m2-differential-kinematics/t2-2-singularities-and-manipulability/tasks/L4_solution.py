import numpy as np


def path_points(center, length, n=41):
    cx, cy = center
    xs = np.linspace(cx - length / 2, cx + length / 2, n)
    return np.column_stack([xs, np.full(n, float(cy))])


def _w_at(points, l1, l2):
    r2 = np.sum(np.asarray(points) ** 2, axis=-1)
    c2 = (r2 - l1 ** 2 - l2 ** 2) / (2 * l1 * l2)
    w = l1 * l2 * np.sqrt(np.clip(1 - c2 ** 2, 0.0, None))
    return np.where(np.abs(c2) <= 1.0, w, 0.0)


def min_manipulability(center, length, l1, l2, n=41):
    return float(np.min(_w_at(path_points(center, length, n), l1, l2)))


def best_center(length, l1, l2):
    # coarse grid, then a local refinement
    best, bc = -1.0, (0.0, 0.0)
    R = l1 + l2
    for cx in np.linspace(-R, R, 81):
        for cy in np.linspace(-R, R, 81):
            v = min_manipulability((cx, cy), length, l1, l2)
            if v > best:
                best, bc = v, (cx, cy)
    step = 2 * R / 80
    for _ in range(30):
        improved = False
        for dx, dy in [(step, 0), (-step, 0), (0, step), (0, -step)]:
            c = (bc[0] + dx, bc[1] + dy)
            v = min_manipulability(c, length, l1, l2)
            if v > best:
                best, bc, improved = v, c, True
        if not improved:
            step /= 2
    return bc
