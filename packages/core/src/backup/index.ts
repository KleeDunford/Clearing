/**
 * A backup file: everything the person has written, in one file they keep, what they started and left
 * halfway, and how they like the app to look. No photos and no reminders (those belong to the phone).
 * Pure: the app reads and writes the file.
 */
import {
  applyChanges,
  COLLECTIONS,
  DEFAULT_SETTINGS,
  DEVICE_ONLY,
  list,
  patchMain,
  put,
  SCHEMA_VERSION,
  settingsOf,
} from "../data";
import { combineRecords, sameContent } from "../sync/combine";
import type { Change, CollectionName, Collections, Data, Draft, Ms } from "../types";
import { bringHalfway, lastChanged } from "./halfway";
import { endWelcome, joinLives, joinsAs, keepLines, startOf } from "./new-phone";
import type { Start } from "./new-phone";
import { areOwnSettings, isDraft, isRecord, isTime, OWN_SETTING_NAMES } from "./shapes";
import type { OwnSettings } from "./shapes";

export type { Start as BackupStart };
export { needsCopy } from "./needs-copy";

const FORMAT = "clearing-backup";

/** Collections that may leave the device by sync. A file has them too, and what was left halfway. */
export const PORTABLE = COLLECTIONS.filter((c) => !DEVICE_ONLY.includes(c));

export interface Backup {
  format: typeof FORMAT;
  /** SCHEMA_VERSION of the app that wrote it. */
  schema: number;
  exportedAt: Ms;
  appVersion: string;
  /** Always false. Photos stay on the device they were taken on. */
  photosIncluded: false;
  records: { [C in CollectionName]?: Collections[C][] };
  /** How they like the app to look and work. Not in files from before 2027. */
  settings?: OwnSettings;
  /** What was started and left halfway. Not in files from before 2027. */
  drafts?: Draft[];
}

export type BackupProblem =
  | "notClearing" // some other file
  | "newerVersion" // made by a newer app: update this one first
  | "damaged"; // one of ours, but cut off or changed

export type ParsedBackup =
  | {
      ok: true;
      backup: Backup;
      /** Records left out because they could not be read. */ dropped: number;
    }
  | { ok: false; problem: BackupProblem };

/** One step per version: MIGRATIONS[1] turns a version 1 record into a version 2 record. */
export type Migration = (collection: CollectionName, record: unknown) => unknown;
export type Migrations = Readonly<Record<number, Migration>>;
/**
 * Empty while SCHEMA_VERSION is 1. When a stored shape changes, bump SCHEMA_VERSION and add the
 * step here. Backup files, synced records and the app's own storage all use it. A step can meet a
 * record that has the new shape already, because saving was stopped half-way: leave that as it is.
 */
export const MIGRATIONS: Migrations = {};

/** Brings a record up to today's shape, without checking it. Throws where a step does. */
function upgrade(
  collection: CollectionName,
  value: unknown,
  schema: number,
  migrations = MIGRATIONS,
  current = SCHEMA_VERSION,
): unknown {
  let record = value;
  for (let v = schema; v < current; v++) record = migrations[v]?.(collection, record) ?? record;
  return record;
}

/** Brings a record up to today's shape and checks it. Null when it can't be read. */
export function readRecord<C extends CollectionName>(
  collection: C,
  value: unknown,
  schema: number,
  migrations = MIGRATIONS,
  current = SCHEMA_VERSION,
): Collections[C] | null {
  try {
    const record = upgrade(collection, value, schema, migrations, current);
    return isRecord(collection, record) ? record : null;
  } catch {
    return null; // A migration met something it didn't expect.
  }
}

export function exportData(data: Data, now: Ms, appVersion: string): Backup {
  return {
    format: FORMAT,
    schema: SCHEMA_VERSION,
    exportedAt: now,
    appVersion,
    photosIncluded: false,
    records: Object.fromEntries(PORTABLE.map((c) => [c, list(data, c)])),
    settings: ownSettings(settingsOf(data)),
    // One from an older version of the app can't be gone on with, here or there.
    drafts: list(data, "drafts").filter(isDraft),
  };
}

const ownSettings = (from: OwnSettings) =>
  Object.fromEntries(OWN_SETTING_NAMES.map((name) => [name, from[name]])) as unknown as OwnSettings;

export function parseBackup(text: string): ParsedBackup {
  let file: Partial<Backup> | null;
  try {
    // Some editors put an invisible mark at the start of a file they save.
    file = JSON.parse(text.replace(/^\uFEFF/, "")) as Partial<Backup> | null;
  } catch {
    // Not even JSON. If it still says it is ours, it was cut off on the way.
    return { ok: false, problem: text.includes(`"${FORMAT}"`) ? "damaged" : "notClearing" };
  }
  if (typeof file !== "object" || file?.format !== FORMAT)
    return { ok: false, problem: "notClearing" };
  const { schema, exportedAt, appVersion } = file;
  if (typeof schema === "number" && schema > SCHEMA_VERSION)
    return { ok: false, problem: "newerVersion" };
  if (!Number.isInteger(schema) || schema! < 1 || !isTime(exportedAt) || !file.records)
    return { ok: false, problem: "damaged" };

  const records: Record<string, unknown[]> = {};
  let read = 0;
  let dropped = 0;
  for (const [name, rows] of Object.entries(file.records as Record<string, unknown>)) {
    const collection = PORTABLE.find((c) => c === name);
    if (!Array.isArray(rows) || !collection) {
      dropped += Array.isArray(rows) ? rows.length : 1;
      continue;
    }
    const good = rows.map((r) => readRecord(collection, r, schema!)).filter((r) => r !== null);
    records[collection] = good;
    read += good.length;
    dropped += rows.length - good.length;
  }
  const halfway = Array.isArray(file.drafts) ? (file.drafts as unknown[]) : [];
  const drafts = halfway.filter(isDraft);
  dropped += halfway.length - drafts.length;
  if (!read && dropped) return { ok: false, problem: "damaged" };
  const settings = areOwnSettings(file.settings) ? ownSettings(file.settings) : undefined;
  return {
    ok: true,
    dropped,
    backup: {
      format: FORMAT,
      schema: SCHEMA_VERSION,
      exportedAt: exportedAt!,
      appVersion: String(appVersion ?? ""),
      photosIncluded: false,
      records: records as Backup["records"],
      ...(settings && { settings }),
      ...(drafts.length && { drafts }),
    },
  };
}

/** Records that hold progress. Both sides are kept: a new phone's fresh start never hides it. */
const PROGRESS: readonly CollectionName[] = ["profile", "course", "safety", "glade"];
/**
 * On a phone that has only just been set up, the file's version of these leads: the words, the hopes,
 * the order of the habits, the rooms and the clearing are the old ones. A safety answer isn't here.
 * What they said tonight about the way to the door is truer than what an old file says.
 */
const OLD_LIFE: readonly CollectionName[] = ["profile", "course", "glade", "rooms", "sorts"];

/**
 * What to store when a backup has a record this device has too. Null: leave ours as it is.
 * A time in the future says the clock was wrong, not which one is newer: then both are kept too.
 * So are two that began apart: an evening looked back on here, on a new phone, before the backup
 * with the same evening in it was brought in.
 */
function pick<C extends CollectionName>(
  collection: C,
  ours: Collections[C],
  theirs: Collections[C],
  start: Start,
  now: Ms,
): Collections[C] | null {
  if (collection === "ledger" || sameContent(ours, theirs)) return null;
  const honest = theirs.updatedAt <= now;
  const leads = start === "new" && OLD_LIFE.includes(collection);
  const newer = leads || (honest && theirs.updatedAt > ours.updatedAt);
  const apart = theirs.createdAt !== ours.createdAt;
  if (honest && !apart && !PROGRESS.includes(collection)) return newer ? theirs : null;
  const both = newer
    ? combineRecords(collection, theirs, ours)
    : combineRecords(collection, ours, theirs);
  if (sameContent(both, ours)) return null;
  return { ...both, updatedAt: Math.max(now, ours.updatedAt + 1) };
}

/**
 * What bringing a file in means here: this device is "empty", it has only just been set up ("new"),
 * or it has days of its own ("lived").
 */
export const importInto = (data: Data, backup: Backup, now: Ms): Start =>
  startOf(data, backup.records, now);

/**
 * Adds a backup to what is on the device. The newer version of each record wins, two different
 * records with one id are joined, seeds are kept by id, and nothing they wrote is dropped. On a
 * device that has only just been set up, the life in the file wins over the fresh start. A room that
 * is in both is there once. Bringing in the same file twice changes nothing.
 */
export function importChanges(before: Data, backup: Backup, now: Ms): Change[] {
  const start = startOf(before, backup.records, now);
  const joined = joinLives(before, backup.records, start, now);
  const changes = [...joined.changes];
  const data = applyChanges(before, changes);
  const profile = (backup.records.profile ?? []).map((p) => joinsAs(before.profile[p.id], p));
  const records = { ...backup.records, profile };
  const bring = <C extends CollectionName>(collection: C) => {
    const mine: Record<string, Collections[C]> = { ...data[collection] };
    for (const theirs of (records[collection] ?? []) as Collections[C][]) {
      if (collection === "rooms" && joined.rooms.has(theirs.id)) continue;
      const ours = mine[theirs.id];
      const result = ours
        ? pick(collection, ours, theirs, start, now)
        : { ...theirs, updatedAt: Math.min(theirs.updatedAt, now) };
      if (!result) continue;
      mine[theirs.id] = result;
      changes.push(put(collection, result));
    }
  };
  PORTABLE.forEach(bring);
  const after = applyChanges(before, changes);
  const here = lastChanged(before);
  return [
    ...changes,
    ...endWelcome(before, after),
    ...keepLines(joined.lines, after, now),
    ...lookAndFeel(before, backup, start, now),
    ...bringHalfway(after, backup.drafts ?? [], { start, here }, now),
  ];
}

/** Their text size and the rest, on a phone where they haven't chosen anything else yet. */
function lookAndFeel(data: Data, { settings }: Backup, start: Start, now: Ms): Change[] {
  if (!settings || start === "lived") return [];
  const here = settingsOf(data);
  const names = OWN_SETTING_NAMES.filter(
    (name) =>
      (here[name] ?? false) === (DEFAULT_SETTINGS[name] ?? false) &&
      (settings[name] ?? false) !== (here[name] ?? false),
  );
  if (!names.length) return [];
  const patch = Object.fromEntries(names.map((name) => [name, settings[name]]));
  return [patchMain(data, "settings", patch, now)];
}
