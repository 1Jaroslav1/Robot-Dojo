import numpy as np

def _feet(q, model):
    q = np.asarray(q, float); out = []
    nj = len(model["links"])
    for i, h in enumerate(model["hips"]):
        c, s = np.cos(q[2]), np.sin(q[2])
        p = q[:2] + np.array([c * h[0] - s * h[1], s * h[0] + c * h[1]])
        phi = q[2]
        for j, l in enumerate(model["links"]):
            phi += q[3 + i * nj + j]
            p = p + l * np.array([np.sin(phi), -np.cos(phi)])
        out.append(p)
    return np.array(out)

def _ref(q, model, eps=1e-6):
    q = np.asarray(q, float); n = q.size
    J = np.zeros((2 * len(model["hips"]), n))
    for k in range(n):
        e = np.zeros(n); e[k] = eps
        J[:, k] = ((_feet(q + e, model) - _feet(q - e, model)) / (2 * eps)).ravel()
    return J

def test_biped_three_links():
    model = {"hips": [(0.05, -0.25), (-0.05, -0.25)], "links": [0.4, 0.4, 0.12]}
    q = np.array([0.1, 0.95, 0.08, 0.3, -0.6, 0.25, -0.2, 0.1, 0.05])
    J = np.asarray(contact_jacobian(q, model))
    assert J.shape == (4, 9), f"shape {J.shape}"
    close(J, _ref(q, model), 1e-6)

def test_quadruped_two_links():
    model = {"hips": [(0.3, 0.0), (0.3, 0.0), (-0.3, 0.0), (-0.3, 0.0)], "links": [0.25, 0.25]}
    q = np.array([0.0, 0.4, -0.1, 0.5, -0.9, 0.3, -0.7, 0.6, -1.0, 0.2, -0.5])
    J = np.asarray(contact_jacobian(q, model))
    assert J.shape == (8, 11), f"shape {J.shape}"
    close(J, _ref(q, model), 1e-6)
