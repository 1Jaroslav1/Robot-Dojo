import numpy as np

def test_trot_table():
    G = np.asarray(gait_table("trot", 20))
    assert G.shape == (20, 4), G.shape
    assert np.array_equal(G[:, 0], G[:, 3]) and np.array_equal(G[:, 1], G[:, 2])
    assert np.all(G[:, 0] + G[:, 1] == 1), "the two diagonal pairs must alternate"
    close(G.mean(0), [0.5] * 4, 1e-12)
    assert G[0].tolist() == [1, 0, 0, 1]

def test_pace_and_bound():
    P = np.asarray(gait_table("pace", 16)); B = np.asarray(gait_table("bound", 16))
    assert np.array_equal(P[:, 0], P[:, 2]) and np.array_equal(P[:, 1], P[:, 3])
    assert np.array_equal(B[:, 0], B[:, 1]) and np.array_equal(B[:, 2], B[:, 3])
    assert np.all(B[:, 0] + B[:, 2] == 1)

def test_walk():
    G = np.asarray(gait_table("walk", 40))
    close(G.mean(0), [0.75] * 4, 1e-12)
    assert G.sum(1).min() >= 3, "a walk keeps at least three feet on the ground"
    lift = []
    for leg in range(4):
        k = [i for i in range(40) if G[i - 1, leg] == 1 and G[i, leg] == 0][0]
        lift.append(k)
    order = [["LF", "RF", "LH", "RH"][i] for i in np.argsort(lift)]
    # cyclic order LH -> LF -> RH -> RF
    s = order * 2
    assert "LH,LF,RH,RF" in ",".join(s), f"lift-off order {order}"

def test_params_and_errors():
    off, duty = gait_params("trot")
    close(off, [0, 0.5, 0.5, 0], 1e-12); close(duty, 0.5, 1e-12)
    try:
        gait_params("gallop-ish")
    except ValueError:
        return
    assert False, "expected ValueError"
