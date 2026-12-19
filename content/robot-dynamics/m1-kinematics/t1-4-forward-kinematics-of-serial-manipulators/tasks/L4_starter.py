import numpy as np
import xml.etree.ElementTree as ET


def fk_from_urdf(urdf_xml, q):
    """4x4 pose of the last link in the root-link frame for joint values q (movable joints, chain order)."""
    root = ET.fromstring(urdf_xml)
    joints = root.findall("joint")
    raise NotImplementedError("walk the chain from the root link and multiply the joint transforms")
