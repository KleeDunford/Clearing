/**
 * A backup file: everything the person has written, in one file they keep. No photos, no settings
 * (those describe the device) and nothing half-finished. Pure: the app reads and writes the file.
 */
import { COLLECTIONS, DEVICE_ONLY, list, put, SCHEMA_VERSION } from "../data";
import { combineRecords, sameContent } from "../sync/combine";
import type { Change, CollectionName, Collections, Data, Ms } from "../types";
import { isRecord, isTime } from "./shapes";

const FORMAT = "clearing-backup";

/** Collections that may leave the device, in a file or by sync. */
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
 * step here. Backup files, synced records and the records on this device all go through it. A step
 * leaves a record it has already changed as it is: an upgrade that was cut off is done again.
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

/**
 * The same for a record on this device. Settings and drafts never leave it and have no shape to
 * check, so for those an id is enough.
 */
export function readStored(
  collection: CollectionName,
  value: unknown,
  schema: number,
  migrations = MIGRATIONS,
  current = SCHEMA_VERSION,
): Collections[CollectionName] | null {
  if (!DEVICE_ONLY.includes(collection))
    return readRecord(collection, value, schema, migrations, current);
  try {
    const record = upgrade(collection, value, schema, migrations, current);
    const { id } = (record ?? {}) as { id?: unknown };
    return typeof id === "string" ? (record as Collections["settings" | "drafts"]) : null;
  } catch {
    return null;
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
  };
}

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
  if (!read && dropped) return { ok: false, problem: "damaged" };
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
    },
  };
}

/** Records that hold progress. Both sides are kept: a new phone's fresh start never hides it. */
const PROGRESS: readonly CollectionName[] = ["profile", "course", "safety", "glade"];

/**
 * What to store when a backup has a record this device has too. Null: leave ours as it is.
 * A time in the future says the clock was wrong, not which one is newer: then both are kept too.
 */
function pick<C extends CollectionName>(
  collection: C,
  ours: Collections[C],
  theirs: Collections[C],
  now: Ms,
): Collections[C] | null {
  if (collection === "ledger" || sameContent(ours, theirs)) return null;
  const honest = theirs.updatedAt <= now;
  const newer = honest && theirs.updatedAt > ours.updatedAt;
  if (honest && !PROGRESS.includes(collection)) return newer ? theirs : null;
  const both = newer
    ? combineRecords(collection, theirs, ours)
    : combineRecords(collection, ours, theirs);
  if (sameContent(both, ours)) return null;
  return { ...both, updatedAt: Math.max(now, ours.updatedAt + 1) };
}

/**
 * Adds a backup to what is on the device. The newer version of each record wins, seeds are joined
 * by id, and nothing is deleted. Bringing in the same file twice changes nothing.
 */
export function importChanges(data: Data, backup: Backup, now: Ms): Change[] {
  const changes: Change[] = [];
  const bring = <C extends CollectionName>(collection: C) => {
    const mine: Record<string, Collections[C]> = { ...data[collection] };
    for (const theirs of (backup.records[collection] ?? []) as Collections[C][]) {
      const ours = mine[theirs.id];
      const result = ours
        ? pick(collection, ours, theirs, now)
        : { ...theirs, updatedAt: Math.min(theirs.updatedAt, now) };
      if (!result) continue;
      mine[theirs.id] = result;
      changes.push(put(collection, result));
    }
  };
  PORTABLE.forEach(bring);
  return changes;
}
