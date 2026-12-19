import numpy as np

def test_trot_diagonals():
    G = np.asarray(gait_table("trot", 8))
    assert G.shape == (8, 4)
    assert np.array_equal(G[:, 0], G[:, 3]) and np.array_equal(G[:, 1], G[:, 2])
