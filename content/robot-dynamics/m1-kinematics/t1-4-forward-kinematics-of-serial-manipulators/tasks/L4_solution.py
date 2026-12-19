import numpy as np
import xml.etree.ElementTree as ET


def _rot(u, a):
    u = np.asarray(u, float)
    u = u / np.linalg.norm(u)
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _rpy(r, p, y):
    return _rot([0, 0, 1], y) @ _rot([0, 1, 0], p) @ _rot([1, 0, 0], r)


def _vec(el, attr, default):
    if el is None or el.get(attr) is None:
        return np.array(default, float)
    return np.array([float(v) for v in el.get(attr).split()])


def fk_from_urdf(urdf_xml, q):
    root = ET.fromstring(urdf_xml)
    by_parent = {}
    children = set()
    for j in root.findall("joint"):
        p = j.find("parent").get("link")
        c = j.find("child").get("link")
        by_parent[p] = j
        children.add(c)
    links = [l.get("name") for l in root.findall("link")]
    cur = next(l for l in links if l not in children)
    T = np.eye(4)
    k = 0
    while cur in by_parent:
        j = by_parent[cur]
        o = j.find("origin")
        A = np.eye(4)
        A[:3, :3] = _rpy(*_vec(o, "rpy", [0, 0, 0]))
        A[:3, 3] = _vec(o, "xyz", [0, 0, 0])
        T = T @ A
        if j.get("type") in ("revolute", "continuous"):
            R = np.eye(4)
            R[:3, :3] = _rot(_vec(j.find("axis"), "xyz", [1, 0, 0]), q[k])
            T = T @ R
            k += 1
        cur = j.find("child").get("link")
    return T
