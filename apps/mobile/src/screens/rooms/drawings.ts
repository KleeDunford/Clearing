import type { RoomKind } from "@clearing/core";
import type { SpotName } from "@/components/art";

/** What each room is for, as a small drawing. Never the room itself, and never what is in it. */
export const ROOM_ART: Record<RoomKind, SpotName> = {
  kitchen: "kettle",
  bedroom: "bed",
  bathroom: "bath",
  living: "armchair",
  hall: "coat",
  dining: "plate",
  office: "desk",
  garage: "toolbox",
  outside: "wateringCan",
  other: "cupboard",
};
