from __future__ import annotations
import numpy as np
from numpy.typing import NDArray

G = 9.81
L1, L2 = 0.6, 0.4      # 2R arm, point masses at the link tips; the payload sits at the tip


def regressor(
    q: NDArray[np.float64],
    dq: NDArray[np.float64],
    dq_r: NDArray[np.float64],
    ddq_r: NDArray[np.float64],
) -> NDArray[np.float64]:
    """Y such that the payload's share of M ddq_r + C dq_r + g equals Y * m_payload.
    (A tip payload adds to the tip mass, so Y = d/dm2 of M ddq_r + C dq_r + g.)

    Args:
        q: shape (2,)
        dq: shape (2,)
        dq_r: shape (2,)
        ddq_r: shape (2,)

    Returns:
        shape (2,)
    """
    # TODO
    return np.zeros(2)


class SlotineLi:
    """Adaptive computed torque (Slotine-Li) for an unknown tip payload mass.
    model["M"](q), model["C"](q, dq), model["g"](q): the arm WITHOUT payload.
        e = q - q_d,  dq_r = dq_d - Lam e,  ddq_r = ddq_d - Lam (dq - dq_d),  s = dq - dq_r
        tau = M ddq_r + C dq_r + g + Y a_hat - KD s
        a_hat <- a_hat - dt * gamma * Y . s
    """

    def __init__(self, model, Lam, KD, gamma, a0=0.0):
        self.model, self.Lam, self.KD, self.gamma = model, Lam, KD, gamma
        self.a_hat = a0

    def torque(self, q, dq, q_d, dq_d, ddq_d, dt):
        # TODO: implement the law above (and update self.a_hat)
        return self.model["g"](q)
