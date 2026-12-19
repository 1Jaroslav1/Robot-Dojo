import numpy as np

URDF_2R = """<robot name="two_r">
  <link name="base"/><link name="l1"/><link name="l2"/>
  <joint name="j1" type="revolute"><parent link="base"/><child link="l1"/><axis xyz="0 0 1"/></joint>
  <joint name="j2" type="revolute"><parent link="l1"/><child link="l2"/>
    <origin xyz="1 0 0"/><axis xyz="0 0 1"/></joint>
  <joint name="tool" type="fixed"><parent link="l2"/><child link="ee"/><origin xyz="1 0 0"/></joint>
  <link name="ee"/>
</robot>"""


def test_2r_plan_value():
    close(np.asarray(fk_from_urdf(URDF_2R, [0.0, np.pi / 2]), float)[:3, 3], [1.0, 1.0, 0.0], 1e-12)
