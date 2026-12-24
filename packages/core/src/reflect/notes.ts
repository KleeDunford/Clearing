/**
 * What else there was on a day, beside what came in, what went out and the sorting: a memory they
 * wrote down, a step for their safety, a letter they dealt with, a box they looked into. A line each
 * for the notebook. The rules for safety say what counts there; nothing here counts anything.
 */
import { list } from "../data";
import { safetyNotes } from "../safety/notes";
import type { SafetyNote } from "../safety/notes";
import type { Data, DateKey, Id, WentOut } from "../types";
import { boxLine, lookedInto } from "./day";

type Kind =
  | { kind: "memory"; item: string }
  /** Something that tempted them, and that they gave time. */
  | { kind: "waited"; item: string }
  | { kind: "box"; id: Id; label: string }
  | { kind: "checkIn" };
export type DayNote = SafetyNote | (Kind & { on: DateKey; at: number });

/** Worked out once for everything as it is, because a list of days asks for every one of them. */
const known = new WeakMap<Data, Map<DateKey, DayNote[]>>();

function byDay(data: Data): Map<DateKey, DayNote[]> {
  const before = known.get(data);
  if (before) return before;
  const all: DayNote[] = [
    ...safetyNotes(data),
    ...list(data, "memories").map(({ item, journalDate: on, createdAt: at }) => ({
      ...{ kind: "memory" as const, item, on, at },
    })),
    ...list(data, "pauses")
      .filter((p) => p.outcome === "waiting")
      .map(({ item, journalDate: on, createdAt: at }) => ({
        ...{ kind: "waited" as const, item, on, at },
      })),
    ...list(data, "maybeBoxes").flatMap((b) => {
      const on = lookedInto(b);
      return on ? [{ kind: "box" as const, id: b.id, label: b.label, on, at: b.revisitedAt! }] : [];
    }),
    ...list(data, "checkIns").map(({ journalDate: on, createdAt: at }) => ({
      ...{ kind: "checkIn" as const, on, at },
    })),
  ];
  const days = new Map<DateKey, DayNote[]>();
  for (const note of all.sort((a, b) => a.at - b.at))
    days.set(note.on, [...(days.get(note.on) ?? []), note]);
  known.set(data, days);
  return days;
}

/** In the order they did them. A box that left that day is on the list of what went out already. */
export const notesOn = (
  data: Data,
  { id, wentOut }: { id: DateKey; wentOut: readonly WentOut[] },
): readonly DayNote[] =>
  (byDay(data).get(id) ?? []).filter(
    (note) => note.kind !== "box" || !wentOut.some((w) => w.id === boxLine(note.id)),
  );
