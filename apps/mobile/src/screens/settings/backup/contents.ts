import type { backup } from "@clearing/content/settings";
import { importChanges, parseBackup, PORTABLE } from "@clearing/core";
import type { Backup, BackupProblem, Data, Ms } from "@clearing/core";

type Has = Parameters<typeof backup.restore.holds>[0];

/** What the file has, in the few kinds of thing a person would look for. */
function contentsOf({ records }: Backup): Has {
  const count = (...names: (keyof Backup["records"])[]) =>
    names.reduce((sum, name) => sum + (records[name]?.length ?? 0), 0);
  return {
    lookBacks: count("reflections"),
    practice: count("pauses", "sorts"),
    rooms: count("rooms"),
    notes: count("memories", "ownWords", "thankYous"),
    lessons: records.course?.filter((day) => day.completedAt !== null).length ?? 0,
    glade: count("glade") > 0,
  };
}

/** Anything a backup would hold: not true on a new or erased device. */
export const hasEntries = (data: Data) =>
  PORTABLE.some((collection) => Object.keys(data[collection]).length > 0);

export type Opened =
  | { status: "problem"; problem: BackupProblem }
  /** Everything in it is here already, so there is nothing to ask. */
  | { status: "nothingNew" }
  | {
      status: "ready";
      backup: Backup;
      dropped: number;
      has: Has;
      /** This device has entries of its own, and the file adds to them. */
      joins: boolean;
    };

/** Reads a chosen file and says what bringing it in would mean. Changes nothing. */
export function openBackup(text: string, data: Data, now: Ms): Opened {
  const parsed = parseBackup(text);
  if (!parsed.ok) return { status: "problem", problem: parsed.problem };
  const { backup, dropped } = parsed;
  if (!importChanges(data, backup, now).length) return { status: "nothingNew" };
  return { status: "ready", backup, dropped, has: contentsOf(backup), joins: hasEntries(data) };
}
