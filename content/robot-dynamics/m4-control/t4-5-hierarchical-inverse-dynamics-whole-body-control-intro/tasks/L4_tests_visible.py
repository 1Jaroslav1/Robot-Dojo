import numpy as np


def test_keys_present():
    p = {"J1": np.array([[1.0, 0.0]]), "b1": np.array([1.0]), "J2": np.array([[0.0, 1.0]]), "b2": np.array([1.0]),
         "M": np.eye(2), "h": np.zeros(2), "tau_min": -10 * np.ones(2), "tau_max": 10 * np.ones(2)}
    r = compare_methods([p])
    for k in ["ns_time", "qp_time", "ns_violation", "qp_violation", "ns_task1", "qp_task1"]:
        assert k in r, f"missing key {k}"
