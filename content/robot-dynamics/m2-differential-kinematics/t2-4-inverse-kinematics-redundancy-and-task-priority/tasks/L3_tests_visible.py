import numpy as np


def test_projector_annihilates():
    J = np.array([[1.0, 2.0, 3.0], [0.0, 1.0, -1.0]])
    close(J @ np.asarray(nullspace_projector(J)), np.zeros((2, 3)), 1e-12)
