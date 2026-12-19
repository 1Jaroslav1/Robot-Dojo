import numpy as np

def stability_margin(com, tri):
    """Signed distance (m) from the CoM projection to the nearest edge (positive inside)."""
    # TODO: for each edge, signed distance of the CoM to the edge line, with the sign chosen
    #       so that the opposite vertex is on the positive side; return the minimum
    raise NotImplementedError("stability_margin")


def com_in_triangle(com, tri):
    """True when the CoM projection is inside the triangle or on its border."""
    # TODO
    raise NotImplementedError("com_in_triangle")
