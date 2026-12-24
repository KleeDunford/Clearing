import type { SafetyItem } from "@clearing/core";
import { Sketch, Spot } from "@/components/art";
import type { Drawing, SpotName } from "@/components/art";

/** What each thing on the safety list is about, never what is wrong with it. */
const ART: Record<SafetyItem, SpotName | Drawing> = {
  exits: "door",
  paths: "hall",
  heaters: {
    wash: [
      ["clay", "M24 40L98 37L99 82L26 84Z"],
      ["honey", "M34 49L88 47L89 72L35 74Z"],
    ],
    line:
      "M20 34R19 30 24 29L95 27R100 27 101 32L102 84R102 89 97 89L25 91R20 91 20 86Z" +
      "M30 91L28 101L36 101L38 91M84 90L86 100L94 100L92 89" +
      "M34 45L34 78M46 45L46 78M58 44L58 77M70 44L70 77M82 44L82 77",
    fine:
      "M29 41L91 39M29 81L91 80M95 36L95 36.5M95 42L95 42.5" +
      "M44 22R41 17 45 13 42 8M61 21R58 16 62 12 59 7M78 20R75 15 79 11 76 6",
  },
  stove: "kettle",
  alarms: "alarm",
  outlets: {
    wash: [
      ["stone", "M20 25L62 23L63 85L22 87Z"],
      ["honey", "M78 62L99 60L100 84L80 86Z"],
    ],
    line:
      "M17 25R17 20 22 20L58 18R63 18 63 23L64 82R64 87 59 87L23 89R18 89 18 84Z" +
      "M76 60L97 58R101 58 101 62L102 80R96 90 89 90 81 89 78 80Z" +
      "M82 59L81 47M94 58L93 46" +
      "M90 90R92 102 80 106 60 104 40 107 12 105",
    fine:
      "M33 34L33 42M47 33L47 41M33 60L33 68M47 59L47 67" +
      "M38 48R40 45 43 48M38 74R40 71 43 74M40 53L40 54M83 66L96 65",
  },
  stairs: {
    wash: [
      ["honey", "M12 88L34 88L34 72L55 71L55 55L76 54L76 38L104 37L104 104L12 104Z"],
      ["clay", "M8 53L88 6L91 11L11 59Z", 0.8],
    ],
    line:
      "M10 104L10 89L33 88L33 72L54 71L54 55L75 54L75 38L105 37L105 103L10 104" +
      "M7 54L87 6L91 11L11 60Z" +
      "M20 54L20 88M42 41L42 71M64 28L64 54M85 15L85 37",
    fine: "M33 88L33 103M54 71L54 88M75 54L75 70M40 96L48 95M62 79L70 78M84 60L94 59M83 86L95 85",
  },
  water: {
    wash: [
      ["sky", "M33 62R60 68 88 61L82 99R60 105 39 100Z"],
      ["sky", "M60 13R52 26 53 33 60 38 67 33 68 26 60 13Z"],
    ],
    line:
      "M29 56R31 51 60 49 89 50 91 55 88 60 60 63 33 61 29 56" +
      "M31 60L38 100R60 107 83 99L89 59" +
      "M60 11R51 26 52 34 60 39 68 34 69 26 60 11",
    fine:
      "M30 57R22 76 34 88 60 92 86 87 98 75 90 56M56 30R57 34 60 35" +
      "M40 68R48 71 56 69M66 71R73 73 80 69" +
      "M46 43R49 45 48 47M74 43R71 45 72 47",
  },
  bathroom: "bath",
  bed: "bed",
  housing: "letter",
};

export function SafetyArt({
  item,
  size,
  trim,
}: {
  item: SafetyItem;
  size: number;
  trim?: boolean;
}) {
  const art = ART[item];
  return typeof art === "string" ? (
    <Spot name={art} size={size} trim={trim} />
  ) : (
    <Sketch drawing={art} size={size} trim={trim} />
  );
}
