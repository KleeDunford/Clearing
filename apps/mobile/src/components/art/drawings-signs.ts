/**
 * The three piles, as three little cards folded to stand on a table. The card is the same each
 * time and so is the amount of paint, because no pile is better than another: what stays at home,
 * what flies on, and what waits in a box.
 */
import type { SpotName } from "@clearing/content";
import type { Drawing } from "./drawings";

const card = "M14 23L103 18L112 98L6 103ZM103 18L117 90L112 98";
const shadow = "M12 109L62 107M96 105L118 102";

export const signs = {
  keep: {
    wash: [["leaf", "M37 56L60 35L85 53L85 88L40 91Z"]],
    line: card + "M28 60L58 31L92 56M37 53L40 91L85 88L82 49M53 91L52 72L66 71L68 90",
    fine: shadow + "M73 40L72 28L80 28L81 47M45 63L45 71M75 61L75 69",
  },
  letGo: {
    wash: [["sky", "M30 80R48 74 62 66 76 54 88 56 82 72 70 84 52 91 38 90Z"]],
    line:
      card +
      "M102 54L91 51R84 43 75 47 66 56 50 67 36 73 19 75L28 82L20 91R38 94 56 92 74 84 86 71 91 58L102 54" +
      "M72 60R70 46 60 33 41 27R40 34 43 40L36 40R39 49 46 54L42 56R48 63 57 66",
    fine:
      shadow +
      "M84 53L84 53.5M50 35R57 41 62 50M46 45R52 49 57 56M50 78R60 80 70 74M30 78L42 78M31 86L42 84",
  },
  maybe: {
    wash: [["honey", "M34 55L86 52L86 88L38 91Z"]],
    line: card + "M27 41L90 37L91 52L28 56ZM33 56L38 91L86 88L85 52M48 55L49 68L68 67L67 54",
    fine: shadow + "M53 62L63 61M44 82L56 81M34 48L46 47",
  },
} satisfies Partial<Record<SpotName, Drawing>>;
