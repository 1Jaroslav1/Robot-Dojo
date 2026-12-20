from __future__ import annotations
import numpy as np
from numpy.typing import ArrayLike, NDArray
import xml.etree.ElementTree as ET


def fk_from_urdf(urdf_xml: str, q: ArrayLike) -> NDArray[np.float64]:
    """4x4 pose of the last link in the root-link frame for joint values q (movable joints, chain order).

    Args:
        q: shape (N,), where N can be any size

    Returns:
        shape (4, 4)
    """
    root = ET.fromstring(urdf_xml)
    joints = root.findall("joint")
    raise NotImplementedError("walk the chain from the root link and multiply the joint transforms")
