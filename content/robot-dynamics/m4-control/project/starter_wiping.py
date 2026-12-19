import numpy as np

# Project 4: wiping robot (planar 3-DoF version, see the statement).
#
# The grader calls, every dt = task["dt"] seconds:
#     tau = wiping_controller(q, dq, t, F_meas, model, task)
# and calls reset() before each run (put any integrator state there).
#
# model: M(q), b(q, dq), g(q), J(q) (2 x 3), Jdot_dq(q, dq) (2,), fk(q) (2,)
#        -- the NOMINAL model, with a 1.0 kg payload at the tip.
# task:  p0 (2,) a point on the table, t_hat (2,) unit vector along the table,
#        n_hat (2,) unit normal pointing out of the table (towards the robot),
#        s_d(t), ds_d(t), dds_d(t): desired position along t_hat measured from p0,
#        F_d = 10.0 N target normal force, q_posture (3,), dt.
# F_meas >= 0: the normal force the table applies to the tool (along n_hat).

_state = {}


def reset():
    _state.clear()


def wiping_controller(q, dq, t, F_meas, model, task):
    # TODO 1: operational-space motion control along t_hat (track s_d)
    # TODO 2: force control along -n_hat (press with F_d; use F_meas as feedback)
    # TODO 3: null-space posture task towards task["q_posture"]
    return model["g"](q)
