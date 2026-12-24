import { roomWords } from "@clearing/content/rooms";
import { settingsOf } from "@clearing/core";
import type { Room } from "@clearing/core";
import { useData } from "@/data";

/**
 * What the browser calls a room's page, in its tab and in its history: "Living room", so two open
 * tabs can be told apart and the history says where to go back to.
 *
 * The history is read by whoever uses the computer, and it stays when the app is locked or its data
 * is erased. So it says only what kind of room this is, in the app's own words, which tells no more
 * than "Clearing" beside it does. It never has the name a person typed, or what the room is for.
 * Someone who asked for "Hide details on Today" is asking for exactly this, and then it says "A
 * room", as it does for a kind of its own.
 */
export function useRoomTitle(room: Room): string | undefined {
  const { discreet } = settingsOf(useData());
  return discreet || room.kind === "other" ? undefined : roomWords.kinds[room.kind].name;
}
