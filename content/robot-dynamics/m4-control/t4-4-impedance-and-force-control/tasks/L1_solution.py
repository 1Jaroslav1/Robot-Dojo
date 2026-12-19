def contact_force(k_robot, k_env, depth):
    k = k_robot * k_env / (k_robot + k_env)
    F = k * depth
    return F, F / k_env
