import type { Drawing } from "@/components/art";
import { hairs, oval } from "@/components/art/ink";

/** What is stuck to his back: wash, line and fine lines. */
const STUCK = {
  leaf: {
    wash: ["rust", "M66 22R60 12 66 5 77 4 88 7 92 15 86 22 76 25Z"],
    line: "M66 24R59 15 65 6 76 3R80 6 87 6 91 9 90 15 92 20R83 25 73 26 66 24",
    fine: "M66 24L86 11M73 19R73 14 75 10M79 15R84 16 87 18M62 28L66 24",
  },
  apple: {
    wash: ["rust", "M78 8R88 6 94 13 90 23 80 28 70 26 76 18 78 8Z"],
    line: "M77 8R68 4 62 11 63 19 69 26 78 27 87 25 92 18 90 9 84 6 77 8",
    fine: "M77 9R76 5 78 1M78 3R84 -1 90 2R85 6 78 4M67 12R66 15 67 18",
  },
} as const;

/** Slow, polite, and worried about most things in turn. Something is stuck to his back. */
const carrying = (stuck: keyof typeof STUCK | null): Drawing => ({
  wash: [
    ["sky", "M4 66R6 38 22 18 48 9 60 10 56 22 42 32 32 46 24 58 14 70 6 84 4 66Z", 0.6],
    ["leaf", "M2 104R20 97 50 101 84 102 113.5 98 112 112 80 113.5 40 113.5 8 113Z", 0.7],
    ["bark", "M37 56R44 38 60 28 80 28 98 40 108 60 107 86 98 102 74 104 60 94 56 76 48 62Z"],
    ["bark", "M80 32R100 42 109 64 107 88 96 103 70 104 58 92 74 88 88 72 90 52 80 32Z"],
    ["chalk", "M14 86R26 76 36 62 46 64 54 76 60 92 54 103 34 100 20 93Z", 0.9],
    ["honey", "M17 86R28 78 37 66 45 71 43 84 31 89Z", 0.55],
    ...(stuck ? [STUCK[stuck].wash] : []),
  ],
  line:
    hairs("M35 58R40 42 52 30 68 25 85 28 99 40 107 60 107 84 102 100", 12, 36, 4.6, 2) +
    hairs("M46 64R52 48 64 39 80 40 92 50 98 68 95 92", 11, 32, 6.4, 5) +
    "M11 84R19 78 26 71 30 64 34 58M12 90R20 95 28 98 38 100R46 104 56 104 64 103" +
    "M41 101R38 106 34 108 36 111R41 112 46 111 48 108L49 104M58 104R56 108 53 110 56 113R61 113 66 112 68 104" +
    "M88 105R86 109 88 112R93 113 98 111 98 105" +
    "M43 73R39 66 43 60 50 62 53 69 49 76" +
    (stuck ? STUCK[stuck].line : ""),
  fine:
    hairs("M58 76R62 60 72 53 82 60 86 74 82 98", 10, 30, 6.5, 9) +
    hairs("M68 92R70 78 76 74", 9, 30, 7, 4) +
    (stuck ? STUCK[stuck].fine : "") +
    "M23 65R27 61 31 63M22 91R26 91 29 89",
  close:
    hairs("M52 92R52 76 58 62 70 46 84 46 94 60", 8, 28, 5, 14) +
    hairs("M36 82R42 90 50 94 56 100", 5, -60, 3.5) +
    hairs("M20 84R28 79 34 74", 4, -30, 3.5) +
    "M20 90L9 96M22 92L14 101M46 66L48 71M38 111L38 109M42 112L42 110",
  dark: oval(11, 87, 3.7, 3.4) + oval(31, 75, 3.3, 3.8),
  light: oval(30, 73.4, 1.1, 1.1) + oval(10, 85.7, 0.9, 0.7),
});

export const hedgehog = carrying("leaf");
const [apple, nothing] = [carrying("apple"), carrying(null)];
/** The same as in the woods: see ../hedgehog.ts. */
export const hedgehogAt = (part: number): Drawing =>
  part === 4 ? apple : part === 7 ? nothing : hedgehog;
