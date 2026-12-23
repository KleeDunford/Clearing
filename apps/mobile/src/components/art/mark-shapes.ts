/**
 * The mark: an open space in a wood, with the sun on the ground. Shared by <Mark>, and by
 * tooling/icons.mjs, which makes the app icons from it. No imports, so plain Node can read it.
 */
export const MARK_SIZE = 1024;

/** The two trees in front. */
export const nearTrees =
  "M175 862C181 820 182 784 182 756C72 728 21 502 212 156C352 460 317 735 202 756C202 784 203 820 209 862Z" +
  "M826 858C831 820 832 788 832 763C728 738 679 535 824 224C995 497 962 744 852 763C852 788 853 820 858 858Z";

/** The two across the clearing. */
export const farTrees =
  "M371 690C374 667 375 649 375 634C320 619 295 498 387 314C460 476 443 622 385 634C385 649 386 667 389 690Z" +
  "M650 684C653 664 653 648 653 635C602 622 579 518 652 358C732 498 716 625 663 635C663 648 663 664 666 684Z";

/** Where the light falls. */
export const sunlight =
  "M328 814C326 782 402 756 508 754C616 752 698 776 700 808C702 842 624 868 516 870C408 872 330 848 328 814Z";
/** The grass around it, faintly lit. */
export const glow =
  "M226 818C222 758 346 710 508 707C676 704 800 750 804 808C808 870 684 918 520 921C352 924 230 878 226 818Z";

/** The app icon's colours, and the same mark drawn straight onto the light and dark pages. */
export const onWood = {
  wood: "#213D2E",
  glow: "#2C4C39",
  near: "#DDE4CB",
  far: "#7F9C7C",
  sun: "#DBB568",
};
export const onPage = { near: "#213D2E", far: "#5E8064", sun: "#DBB568" };
