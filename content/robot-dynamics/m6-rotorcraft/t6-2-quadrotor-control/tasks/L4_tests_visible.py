import numpy as np


def test_single_segment_hits_ends():
    C = np.asarray(min_snap(np.array([[0.0], [1.0]]), [2.0]))
    assert C.shape == (1, 8, 1), C.shape
    close(C[0, :, 0] @ (2.0 ** np.arange(8)), 1.0, 1e-9)
    close(C[0, 0, 0], 0.0, 1e-12)
