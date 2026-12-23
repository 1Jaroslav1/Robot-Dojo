/** Message registry: every namespace in every locale. Generated once; add a namespace by adding both files and a line here. */
import en_common from "./messages/en/common";
import en_nav from "./messages/en/nav";
import en_home from "./messages/en/home";
import en_curriculum from "./messages/en/curriculum";
import en_learn from "./messages/en/learn";
import en_lesson from "./messages/en/lesson";
import en_quiz from "./messages/en/quiz";
import en_task from "./messages/en/task";
import en_project from "./messages/en/project";
import en_assessment from "./messages/en/assessment";
import en_progress from "./messages/en/progress";
import en_interview from "./messages/en/interview";
import en_playground from "./messages/en/playground";
import en_glossary from "./messages/en/glossary";
import en_search from "./messages/en/search";
import en_labkit from "./messages/en/labkit";
import en_frame_lab from "./messages/en/frame-lab";
import en_arm_lab from "./messages/en/arm-lab";
import en_dynamics_lab from "./messages/en/dynamics-lab";
import en_control_lab from "./messages/en/control-lab";
import en_legged_lab from "./messages/en/legged-lab";
import en_drone_lab from "./messages/en/drone-lab";
import en_vector_lab from "./messages/en/vector-lab";
import en_matrix_lab from "./messages/en/matrix-lab";
import en_math_lab from "./messages/en/math-lab";
import en_auth from "./messages/en/auth";
import en_privacy from "./messages/en/privacy";
import pl_auth from "./messages/pl/auth";
import pl_privacy from "./messages/pl/privacy";
import pl_common from "./messages/pl/common";
import pl_nav from "./messages/pl/nav";
import pl_home from "./messages/pl/home";
import pl_curriculum from "./messages/pl/curriculum";
import pl_learn from "./messages/pl/learn";
import pl_lesson from "./messages/pl/lesson";
import pl_quiz from "./messages/pl/quiz";
import pl_task from "./messages/pl/task";
import pl_project from "./messages/pl/project";
import pl_assessment from "./messages/pl/assessment";
import pl_progress from "./messages/pl/progress";
import pl_interview from "./messages/pl/interview";
import pl_playground from "./messages/pl/playground";
import pl_glossary from "./messages/pl/glossary";
import pl_search from "./messages/pl/search";
import pl_labkit from "./messages/pl/labkit";
import pl_frame_lab from "./messages/pl/frame-lab";
import pl_arm_lab from "./messages/pl/arm-lab";
import pl_dynamics_lab from "./messages/pl/dynamics-lab";
import pl_control_lab from "./messages/pl/control-lab";
import pl_legged_lab from "./messages/pl/legged-lab";
import pl_drone_lab from "./messages/pl/drone-lab";
import pl_vector_lab from "./messages/pl/vector-lab";
import pl_matrix_lab from "./messages/pl/matrix-lab";
import pl_math_lab from "./messages/pl/math-lab";

export const NAMESPACES = ["common", "nav", "home", "curriculum", "learn", "lesson", "quiz", "task", "project", "assessment", "progress", "interview", "playground", "glossary", "search", "labkit", "frame-lab", "arm-lab", "dynamics-lab", "control-lab", "legged-lab", "drone-lab", "vector-lab", "matrix-lab", "math-lab", "auth", "privacy"] as const;
export type Namespace = (typeof NAMESPACES)[number];

export const messages = {
  en: {
    "common": en_common,
    "nav": en_nav,
    "home": en_home,
    "curriculum": en_curriculum,
    "learn": en_learn,
    "lesson": en_lesson,
    "quiz": en_quiz,
    "task": en_task,
    "project": en_project,
    "assessment": en_assessment,
    "progress": en_progress,
    "interview": en_interview,
    "playground": en_playground,
    "glossary": en_glossary,
    "search": en_search,
    "labkit": en_labkit,
    "frame-lab": en_frame_lab,
    "arm-lab": en_arm_lab,
    "dynamics-lab": en_dynamics_lab,
    "control-lab": en_control_lab,
    "legged-lab": en_legged_lab,
    "drone-lab": en_drone_lab,
    "vector-lab": en_vector_lab,
    "matrix-lab": en_matrix_lab,
    "math-lab": en_math_lab,
    "auth": en_auth,
    "privacy": en_privacy,
  },
  pl: {
    "common": pl_common,
    "nav": pl_nav,
    "home": pl_home,
    "curriculum": pl_curriculum,
    "learn": pl_learn,
    "lesson": pl_lesson,
    "quiz": pl_quiz,
    "task": pl_task,
    "project": pl_project,
    "assessment": pl_assessment,
    "progress": pl_progress,
    "interview": pl_interview,
    "playground": pl_playground,
    "glossary": pl_glossary,
    "search": pl_search,
    "labkit": pl_labkit,
    "frame-lab": pl_frame_lab,
    "arm-lab": pl_arm_lab,
    "dynamics-lab": pl_dynamics_lab,
    "control-lab": pl_control_lab,
    "legged-lab": pl_legged_lab,
    "drone-lab": pl_drone_lab,
    "vector-lab": pl_vector_lab,
    "matrix-lab": pl_matrix_lab,
    "math-lab": pl_math_lab,
    "auth": pl_auth,
    "privacy": pl_privacy,
  },
} as const;
