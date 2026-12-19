import type en from "../en/curriculum";
import type { Translation } from "../../types";

/** Polish strings for namespace "curriculum". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  title: "Program nauczania",
  goal: "Cel: {goal}",
  recommendedOrder: "Zalecana kolejność",
  comingSoon: "wkrótce",
  step: "krok {n}",
};
export default messages;
