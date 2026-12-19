"""Reference solutions of small dense QPs for the Goldfarb-Idnani port (independent brute force).

Run:  python gen_qp.py   (writes qp.json next to this file)

min 1/2 x'Hx + f'x  s.t.  Aeq x = beq,  Ain x <= bin
Each problem is solved by enumerating active sets and keeping the KKT point
(primal feasible, multipliers of active inequalities >= 0); strictly convex => unique.
"""
import itertools, json, os
import numpy as np

rng = np.random.default_rng(7)


def kkt_bruteforce(H, f, Aeq, beq, Ain, bin_):
    n = H.shape[0]
    m = Ain.shape[0]
    best = None
    for k in range(0, min(m, n - Aeq.shape[0]) + 1):
        for S in itertools.combinations(range(m), k):
            A = np.vstack([Aeq, Ain[list(S)]]) if (Aeq.shape[0] + k) else np.zeros((0, n))
            b = np.concatenate([beq, bin_[list(S)]])
            p = A.shape[0]
            K = np.block([[H, A.T], [A, np.zeros((p, p))]])
            rhs = np.concatenate([-f, b])
            try:
                sol = np.linalg.solve(K, rhs)
            except np.linalg.LinAlgError:
                continue
            x = sol[:n]
            lam = sol[n:]
            if np.any(Ain @ x - bin_ > 1e-9):
                continue
            if np.any(lam[Aeq.shape[0]:] < -1e-9):
                continue
            val = 0.5 * x @ H @ x + f @ x
            if best is None or val < best[1] - 1e-12:
                best = (x, val, sorted(S))
    return best


def main():
    probs = []
    while len(probs) < 12:
        n = int(rng.integers(2, 6))
        p = int(rng.integers(0, min(2, n - 1) + 1))
        m = int(rng.integers(2, 7))
        A = rng.normal(size=(n, n))
        H = A @ A.T + 0.5 * np.eye(n)
        f = rng.normal(size=n) * 3
        Aeq = rng.normal(size=(p, n))
        beq = rng.normal(size=p)
        Ain = rng.normal(size=(m, n))
        bin_ = rng.uniform(-0.5, 1.0, size=m)
        res = kkt_bruteforce(H, f, Aeq, beq, Ain, bin_)
        if res is None:
            continue
        x, val, active = res
        probs.append(dict(H=H.tolist(), f=f.tolist(), Aeq=Aeq.tolist(), beq=beq.tolist(), Ain=Ain.tolist(), bin=bin_.tolist(), x=x.tolist(), value=float(val), active=active))
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "qp.json")
    with open(path, "w") as fh:
        json.dump(probs, fh, indent=1)
    print("wrote", path, "active-set sizes:", [len(p["active"]) for p in probs])


if __name__ == "__main__":
    main()
