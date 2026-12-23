/**
 * The mark: an open space in a wood, with the sun on the ground, in the same ink and washes as the
 * margin drawings. Drawn three times, because a phone's home screen and a browser's tab are far
 * smaller than a page. Shared by <Mark> and by tooling/icons.mjs, which makes the app's icons.
 * Only types are imported, so plain Node can read it.
 */
import type { Drawing } from "./drawings";

/** On a page. */
export const mark: Drawing = {
  wash: [
    [
      "leaf",
      "M26 18R39 42 45 66 40 86 28 92R20 70 26 18ZM96 28R109 50 113 70 107 85 96 90R88 66 96 28Z",
    ],
    ["leaf", "M54 50R62 62 62 71 55 75ZM70 50R77 60 77 69 71 73Z"],
    ["honey", "M35 99R44 91 62 89 80 91 88 98 80 106 60 108 42 106 35 99Z"],
  ],
  line:
    "M26 90R12 86 7 68 10 46 25 14 38 42 43 66 38 84 26 90" +
    "M95 88R82 84 78 66 81 48 94 24 106 48 111 68 106 83 95 88" +
    "M54 74R47 71 46 63 53 47 60 62 60 71 54 74M69 71R63 69 63 61 69 48 75 61 74 69 69 71" +
    "M24 106L25 89M29 107L28 89M92 104L93 87M98 105L97 87M54 81L54 73M69 79L69 70",
  fine:
    "M26 84L25 44M25 66L18 57M25 72L33 62M95 82L94 48M94 68L88 59M95 74L102 65" +
    "M41 106R54 110 70 109 82 104M6 107L16 107M104 106L116 105" +
    "M36 95R35 90 32 87M37 95R38 89 41 86M83 95R82 90 79 87M84 95R85 90 88 88",
};

/** On a home screen, and while the app opens: a thicker pen, and nothing that would clot. */
export const markSmall: Drawing = {
  wash: [
    ["leaf", "M8 98R30 86 62 82 94 86 114 97 98 108 62 112 24 108 8 98Z", 0.22],
    [
      "leaf",
      "M53 40R44 54 42 68 46 78 58 79 62 70 60 54 53 40ZM72 45R64 58 63 68 67 77 77 77 81 68 79 56 72 45Z",
      0.4,
    ],
    [
      "leaf",
      "M27 14R42 42 48 66 42 86 28 92R19 60 27 14ZM95 20R110 48 116 68 110 86 97 92R87 60 95 20Z",
    ],
    ["honey", "M31 97R42 88 61 86 80 88 91 97 80 106 61 108 42 106 31 97Z"],
  ],
  line:
    "M26 90R10 86 5 66 10 42 27 12 41 40 46 64 40 84 26 90" +
    "M96 90R82 86 77 66 81 46 96 20 109 46 114 66 109 84 96 90M26 108L26 68M96 107L96 68",
  fine: "",
};

/** In a browser's tab and in the row of notifications, where it is 16 to 24 points across. */
export const markTiny: Drawing = {
  wash: [
    [
      "leaf",
      "M26 12R42 42 48 66 42 86 28 90 12 86 6 66 12 40ZM96 16R110 46 116 68 110 86 97 90 82 86 76 66 82 42Z",
    ],
    ["honey", "M39 98R46 89 61 88 76 89 83 98 76 107 61 108 46 107 39 98Z"],
  ],
  line:
    "M26 88R10 84 6 66 11 42 27 12 42 40 47 64 41 82 26 88" +
    "M96 88R82 84 76 66 81 44 96 14 110 44 115 66 110 82 96 88M26 112L26 74M96 112L96 74",
  fine: "",
};
