import numpy as np

_URDF_2R = """<robot name="two_r">
  <link name="base"/><link name="l1"/><link name="l2"/><link name="ee"/>
  <joint name="j1" type="revolute"><parent link="base"/><child link="l1"/><axis xyz="0 0 1"/></joint>
  <joint name="j2" type="revolute"><parent link="l1"/><child link="l2"/>
    <origin xyz="1 0 0"/><axis xyz="0 0 1"/></joint>
  <joint name="tool" type="fixed"><parent link="l2"/><child link="ee"/><origin xyz="0.7 0 0"/></joint>
</robot>"""

_URDF_REVERSED = """<robot name="reversed">
  <joint name="tool" type="fixed"><parent link="l2"/><child link="ee"/><origin xyz="0.7 0 0"/></joint>
  <joint name="j2" type="continuous"><parent link="l1"/><child link="l2"/>
    <origin xyz="1 0 0"/><axis xyz="0 0 1"/></joint>
  <joint name="j1" type="revolute"><parent link="base"/><child link="l1"/><axis xyz="0 0 1"/></joint>
  <link name="ee"/><link name="l2"/><link name="l1"/><link name="base"/>
</robot>"""


def _rot(u, a):
    u = np.asarray(u, float) / np.linalg.norm(u)
    K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def _H(R=np.eye(3), p=(0, 0, 0)):
    T = np.eye(4)
    T[:3, :3], T[:3, 3] = R, p
    return T


# (xyz, rpy, axis or None for fixed)
_ARM = [((0, 0, 0.1), (0, 0, 0), (0, 0, 1)),
        ((0, 0.05, 0.3), (np.pi / 2, 0, 0), (0, 0, 2)),
        ((0.4, 0, 0), (0, 0, 0.3), (0, 0, 1)),
        ((0.35, 0, -0.05), (0.2, -0.4, 0.1), (1, 1, 0)),
        ((0, 0, 0.1), (-np.pi / 2, 0, 0), (0, 0, 1)),
        ((0, 0.08, 0), (0, np.pi / 2, 0), (0, 1, 0)),
        ((0, 0, 0.12), (0.1, 0.2, 0.3), None)]


def _arm_xml(order):
    js = []
    for i in order:
        xyz, rpy, ax = _ARM[i]
        typ = "fixed" if ax is None else "revolute"
        a = "" if ax is None else f'<axis xyz="{ax[0]} {ax[1]} {ax[2]}"/>'
        js.append(f'<joint name="j{i}" type="{typ}"><parent link="L{i}"/><child link="L{i + 1}"/>'
                  f'<origin xyz="{xyz[0]!r} {xyz[1]!r} {xyz[2]!r}" rpy="{rpy[0]!r} {rpy[1]!r} {rpy[2]!r}"/>{a}</joint>')
    links = "".join(f'<link name="L{i}"/>' for i in range(len(_ARM) + 1))
    return f'<robot name="arm">{links}{"".join(js)}</robot>'


def _arm_ref(q):
    T = np.eye(4)
    k = 0
    for xyz, rpy, ax in _ARM:
        R = _rot([0, 0, 1], rpy[2]) @ _rot([0, 1, 0], rpy[1]) @ _rot([1, 0, 0], rpy[0])
        T = T @ _H(R, xyz)
        if ax is not None:
            T = T @ _H(_rot(ax, q[k]))
            k += 1
    return T


def _p2r(q, l2=0.7):
    return [np.cos(q[0]) + l2 * np.cos(q[0] + q[1]), np.sin(q[0]) + l2 * np.sin(q[0] + q[1]), 0.0]


def test_2r_against_formula():
    for q in ([0.0, np.pi / 2], [0.3, -1.1], [-2.0, 2.5]):
        T = np.asarray(fk_from_urdf(_URDF_2R, q), float)
        close(T[:3, 3], _p2r(q), 1e-12)
        close(T[:3, :3], _rot([0, 0, 1], q[0] + q[1]), 1e-12)


def test_joints_in_any_order():
    q = [0.8, -0.4]
    close(fk_from_urdf(_URDF_REVERSED, q), fk_from_urdf(_URDF_2R, q), 1e-12)
    close(np.asarray(fk_from_urdf(_URDF_REVERSED, q), float)[:3, 3], _p2r(q), 1e-12)


def test_six_joint_arm_with_rpy_and_fixed_tool():
    rng = np.random.default_rng(161)
    xml = _arm_xml(range(len(_ARM)))
    for q in rng.uniform(-np.pi, np.pi, (10, 6)):
        close(fk_from_urdf(xml, q), _arm_ref(q), 1e-12)


def test_six_joint_arm_shuffled_file():
    rng = np.random.default_rng(162)
    order = rng.permutation(len(_ARM))
    xml = _arm_xml(order)
    q = rng.uniform(-np.pi, np.pi, 6)
    close(fk_from_urdf(xml, q), _arm_ref(q), 1e-12)
