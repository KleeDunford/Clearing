import type { RoomKind } from "@clearing/core";
import type { SpotName } from "@/components/art";

/** What each room is for, as a small drawing. Never the room itself, and never what is in it. */
export const ROOM_ART: Record<RoomKind, SpotName> = {
  kitchen: "kettle",
  bedroom: "bed",
  bathroom: "wave",
  living: "lamp",
  hall: "door",
  dining: "cup",
  office: "notebook",
  garage: "box",
  outside: "seedling",
  other: "window",
};
