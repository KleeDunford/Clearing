import type { backup } from "@clearing/content/settings";
import { importChanges, importInto, parseBackup, PORTABLE, settingsOf } from "@clearing/core";
import { visitWordsIn } from "@clearing/core/share";
import type { Backup, BackupProblem, BackupStart, CollectionName, Data, Ms } from "@clearing/core";
import { Platform } from "react-native";

type Has = Parameters<typeof backup.restore.holds>[0];

/**
 * Under which line of the list each kind of record is. A new kind has to be put somewhere before
 * this compiles, so nothing can be in a file without being said.
 */
const SAID_AS: Record<Exclude<CollectionName, "settings" | "drafts">, keyof Has> = {
  profile: "hopes",
  reflections: "lookBacks",
  pauses: "practice",
  sorts: "practice",
  maybeBoxes: "maybeBoxes",
  rooms: "rooms",
  roomRatings: "rooms",
  safety: "safety",
  checkIns: "checkIns",
  memories: "notes",
  ownWords: "notes",
  thankYous: "notes",
  course: "lessons",
  glade: "glade",
  visits: "glade",
  ledger: "glade",
};

/** What the file has, in the kinds of thing a person would look for. */
export function contentsOf({ records, settings }: Backup): Has {
  const count = (line: keyof Has) =>
    (Object.keys(SAID_AS) as (keyof typeof SAID_AS)[])
      // What they said about a room belongs to the room.
      .filter((name) => SAID_AS[name] === line && name !== "roomRatings")
      .reduce((sum, name) => sum + (records[name]?.length ?? 0), 0);
  return {
    hopes: !!records.profile?.some((p) => p.why || p.values.length || p.roadmap.length),
    visitPage: !!records.profile?.some((p) => visitWordsIn(p).page),
    townNumbers: !!records.profile?.some((p) => visitWordsIn(p).numbers),
    lookBacks: count("lookBacks"),
    practice: count("practice"),
    maybeBoxes: count("maybeBoxes"),
    rooms: count("rooms"),
    safety: !!records.safety?.some((s) => Object.keys(s.answers).length),
    letter: !!records.safety?.some((s) => s.letters?.length),
    checkIns: count("checkIns"),
    notes: count("notes"),
    lessons: records.course?.filter((day) => day.completedAt !== null).length ?? 0,
    glade: count("glade") > 0,
    settings: !!settings,
  };
}

/** Anything a backup would hold: not true on a new or erased device. */
export const hasEntries = (data: Data) =>
  PORTABLE.some((collection) => Object.keys(data[collection]).length > 0);

/**
 * Whether to say that a browser may clear what they wrote: there is something to lose, and they have
 * never made a file. The words are `backup.browser`.
 */
export const needsCopy = (data: Data) =>
  Platform.OS === "web" && !settingsOf(data).backedUpAt && hasEntries(data);

export type Opened =
  | { status: "problem"; problem: BackupProblem }
  /** Everything in it is here already, so there is nothing to ask. */
  | { status: "nothingNew" }
  | {
      status: "ready";
      backup: Backup;
      dropped: number;
      has: Has;
      /** Whether this device is empty, only just set up, or has days of its own. */
      into: BackupStart;
    };

/** Reads a chosen file and says what bringing it in would mean. Changes nothing. */
export function openBackup(text: string, data: Data, now: Ms): Opened {
  const parsed = parseBackup(text);
  if (!parsed.ok) return { status: "problem", problem: parsed.problem };
  const { backup, dropped } = parsed;
  if (!importChanges(data, backup, now).length) return { status: "nothingNew" };
  return {
    status: "ready",
    backup,
    dropped,
    has: contentsOf(backup),
    into: importInto(data, backup, now),
  };
}
