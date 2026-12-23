/**
 * The kind of day it was, as weather: nobody's fault, and never the same for long. For the
 * look-back, and for finding a day again in a list of them.
 */
import type { Reflection } from "@clearing/core";
import type { Drawing } from "./drawings";
import { oval } from "./ink";
import { Sketch } from "./spot";

type DayRating = NonNullable<Reflection["dayRating"]>;

const CLOUD =
  "0 0 -12 -3 -15 -15 -5 -23 4 -23 6 -38 20 -46 34 -42 41 -32 54 -36 66 -28 67 -17 77 -15 80 -4 70 0";
/** A cloud with its flat underside starting at this point. */
const cloudAt = (x: number, y: number) => {
  const [first, second, ...rest] = CLOUD.split(" ").map((n, i) => Number(n) + (i % 2 ? y : x));
  return `M${first} ${second}R${rest.join(" ")}Z`;
};

export const weather: Record<DayRating, Drawing> = {
  1: {
    wash: [
      ["sky", cloudAt(26, 70)],
      ["stone", cloudAt(30, 72), 0.8],
    ],
    line: cloudAt(26, 68) + "M34 80L28 96M52 80L44 102M70 80L64 96M88 80L80 102",
    fine: "",
  },
  2: {
    wash: [["stone", cloudAt(28, 84)]],
    line: cloudAt(26, 82),
    fine: "M36 96R52 93 68 97 86 94",
  },
  3: {
    wash: [
      ["honey", oval(78, 42, 19, 19)],
      ["stone", cloudAt(24, 92), 0.7],
    ],
    line:
      cloudAt(22, 90) + oval(78, 42, 18, 18, 190, 385) + "M78 14L78 8M99 21L104 16M107 42L113 42",
    fine: "",
  },
  4: {
    wash: [
      ["honey", oval(62, 50, 24, 24)],
      ["sky", "M14 94R20 84 34 82 46 86 58 90 48 98 24 99Z", 0.8],
    ],
    line:
      oval(60, 50, 23, 23) +
      "M60 17L60 8M84 27L90 20M93 50L103 50M36 27L30 20M27 50L17 50" +
      "M20 98R12 94 16 86 26 84 34 76 46 80 50 88 62 90 60 98 20 98",
    fine: "",
  },
  5: {
    wash: [["honey", oval(62, 62, 26, 26)]],
    line:
      oval(60, 60, 25, 25) +
      "M60 25L60 12M85 35L94 26M95 60L108 60M85 85L94 94M60 95L60 108M35 85L26 94M25 60L12 60M35 35L26 26",
    fine: "",
  },
};

/** The air round it is cut off, so it still reads at 32 points at the end of a line. */
export function Weather({ day, size = 48 }: { day: DayRating; size?: number }) {
  return <Sketch drawing={weather[day]} size={size} trim="square" />;
}
