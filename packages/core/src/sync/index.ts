/**
 * Optional sync: what to send, how to take in what another device wrote, and the round trip.
 * No network and no clock here: the app passes in a server (services/sync) and the time.
 *
 * The idea: the server gives every write of a record a higher `updated_at`. For each record a
 * device remembers the last one it has seen. A record whose own `updatedAt` differs from that has
 * been changed here and needs sending, so there is no queue to lose. The server takes a write only
 * from a device that has seen the current version; otherwise it hands that version back, the two
 * are combined here, and the result is sent.
 *
 * Seeds (the ledger) are only ever added. Their ids come from what was earned, so two devices
 * earning the same thing write the same entry, and the first one stands.
 */
import { remove, SCHEMA_VERSION } from "../data";
import { PORTABLE, readRecord } from "../backup";
import type { Change, CollectionName, Collections, Data, Id, Ms } from "../types";
import { combineRecords, fingerprint, sameContent } from "./combine";

/** One stored record as it travels, in the server's column names. */
export interface SyncRow {
  collection: string;
  id: Id;
  data: unknown;
  schema: number;
  updated_at: Ms;
  deleted: boolean;
}
/** A row to save. `base` is the version this device last saw; null if it has seen none. */
export interface SyncWrite extends SyncRow {
  base: Ms | null;
}
export interface PullResult {
  rows: SyncRow[];
  cursor: number;
  /** The server's clock. */
  now: Ms;
}
export type PushOutcome =
  | { collection: string; id: Id; result: "saved"; updated_at: Ms }
  /** The server's version stays, and here it is. */
  | ({ result: "kept" } & SyncRow)
  /** Not something the server can store, such as a very long record. */
  | { collection: string; id: Id; result: "refused" };
export interface PushResult {
  results: PushOutcome[];
  /** The highest sequence before and after this push. */
  before: number;
  cursor: number;
  now: Ms;
}
/** The two calls of supabase/migrations. A pull returns up to `limit` rows, 500 at most. */
export interface SyncServer {
  pull(after: number, limit: number): Promise<PullResult>;
  push(rows: SyncWrite[]): Promise<PushResult>;
}

/** What one device remembers about one account. Saved after every step; keys are "rooms/abc". */
export interface SyncState {
  /** Everything up to here has been read. */
  cursor: number;
  /** The server version of each record this device has seen. */
  seen: Record<string, Ms>;
  /** Records deleted, here or elsewhere, and when. */
  gone: Record<string, Ms>;
  /** Writes sent but not confirmed: the reply may have been lost on the way. */
  sent: Record<string, { at: Ms; print: number }>;
  /** Changes that can't be sent, by their `updatedAt`. Tried again once the record changes. */
  refused: Record<string, Ms>;
  /** The server has a record this version of the app can't read. */
  unread: boolean;
}
export const newSyncState = (): SyncState => ({
  cursor: 0,
  seen: {},
  gone: {},
  sent: {},
  refused: {},
  unread: false,
});

export const PAGE = 500;
export const BATCH = 100;

const keyOf = (collection: string, id: Id) => `${collection}/${id}`;
const split = (key: string): [CollectionName, Id] => {
  const slash = key.indexOf("/");
  return [key.slice(0, slash) as CollectionName, key.slice(slash + 1)];
};
const isSynced = (name: string): name is CollectionName =>
  PORTABLE.includes(name as CollectionName);
type AnyRecord = Collections[CollectionName];
const recordIn = (data: Data, collection: CollectionName, id: Id) =>
  data[collection][id] as AnyRecord | undefined;
const store = (collection: CollectionName, value: AnyRecord) =>
  ({ collection, id: value.id, value }) as Change;
const without = <T>(map: Record<string, T>, key: string): Record<string, T> => {
  if (!(key in map)) return map;
  const { [key]: _, ...rest } = map;
  return rest;
};

export interface Step {
  state: SyncState;
  /** To apply with `commit(changes, { remote: true })`. */
  changes: Change[];
}

/**
 * After the person changes something on this device: remembers deletions (a missing record says
 * nothing about why it is missing), and makes sure every edit counts as newer than the version it
 * was made on, even if this device's clock is behind or that version is still on its way.
 */
export function noteCommit(state: SyncState, changes: readonly Change[], now: Ms): Step {
  const gone = { ...state.gone };
  const refused = { ...state.refused };
  const restamped: Change[] = [];
  for (const { collection, id, value } of changes) {
    if (!isSynced(collection) || collection === "ledger") continue;
    const key = keyOf(collection, id);
    const known = Math.max(state.seen[key] ?? -1, gone[key] ?? -1, state.sent[key]?.at ?? -1);
    delete refused[key];
    if (!value) {
      gone[key] = Math.max(now, known + 1);
    } else {
      delete gone[key];
      if (value.updatedAt <= known)
        restamped.push(store(collection, { ...value, updatedAt: known + 1 }));
    }
  }
  return { state: { ...state, gone, refused }, changes: restamped };
}

/** Takes in rows from the server. */
export function receive(state: SyncState, data: Data, rows: readonly SyncRow[], now: Ms): Step {
  const seen = { ...state.seen };
  const refused = { ...state.refused };
  let { gone, sent, unread } = state;
  const changes: Change[] = [];

  for (const row of rows) {
    const { collection, id, updated_at: at } = row;
    if (!isSynced(collection)) continue;
    const key = keyOf(collection, id);
    const known = seen[key];
    if (known !== undefined && at <= known) continue; // Our own write coming back.

    const mine = recordIn(data, collection, id);
    const read = row.deleted ? null : readRecord(collection, row.data, row.schema);
    const theirs: AnyRecord | null = read && { ...read, id, updatedAt: at };
    const ours = mine ? mine.updatedAt : gone[key];
    const waiting = ours !== undefined && ours !== known;
    if (!theirs && !row.deleted) {
      // Unreadable: perhaps written by a newer app. Never write over it. What was changed here
      // waits on this device, and every start looks again, in case an update has learned to read it.
      unread = true;
      if (waiting) refused[key] = ours;
      continue;
    }
    delete refused[key];
    const lost = sent[key]?.print === fingerprint(theirs);
    sent = without(sent, key);
    seen[key] = at;

    // From here, a record left alone while `waiting` differs from `seen`, so it will be sent.
    if (mine && theirs && waiting && collection !== "ledger" && !sameContent(mine, theirs)) {
      // The server has our earlier write; only the reply went missing. Ours is simply newer.
      if (lost) continue;
      const oursIsNewer = Math.min(mine.updatedAt, now) > at;
      const both = oursIsNewer
        ? combineRecords<CollectionName>(collection, mine, theirs)
        : combineRecords<CollectionName>(collection, theirs, mine);
      const updatedAt = Math.max(mine.updatedAt, at + 1);
      changes.push(store(collection, sameContent(both, theirs) ? theirs : { ...both, updatedAt }));
    } else if (mine && !theirs) {
      // Deleted elsewhere. An edit made here after that keeps the record.
      if (waiting && Math.min(mine.updatedAt, now) > at) continue;
      changes.push(remove(collection, id));
      gone = { ...gone, [key]: at };
    } else if (theirs && !mine && waiting && gone[key]! > at) {
      continue; // Deleted here after they changed it.
    } else if (theirs) {
      changes.push(store(collection, theirs));
      gone = without(gone, key);
    } else {
      gone = { ...gone, [key]: at };
    }
  }
  return { state: { ...state, seen, gone, sent, refused, unread }, changes };
}

/** Postgres can't store a null character or half an emoji. Neither says anything: drop them. */
function clean<T extends object>(record: T): T {
  const json = JSON.stringify(record);
  const safe = json.replace(/\\(?:u0000|u[dD][89a-fA-F][0-9a-fA-F]{2}|.)/g, (found) =>
    /^\\u(0000|d[89a-f])/i.test(found) ? "" : found,
  );
  return safe === json ? record : (JSON.parse(safe) as T);
}

/** The next records to send, at most BATCH, with the version each one will have. */
export function nextBatch(state: SyncState, data: Data): Step & { rows: SyncWrite[] } {
  const rows: SyncWrite[] = [];
  const changes: Change[] = [];
  const sent = { ...state.sent };
  for (const collection of PORTABLE) {
    for (const [id, stored] of Object.entries(data[collection])) {
      if (rows.length === BATCH) break;
      const key = keyOf(collection, id);
      const base = state.seen[key] ?? null;
      if (stored.updatedAt === base || state.refused[key] === stored.updatedAt) continue;
      if (collection === "ledger" && base !== null) continue;
      const at = base === null ? stored.updatedAt : Math.max(stored.updatedAt, base + 1);
      const record = clean(at === stored.updatedAt ? stored : { ...stored, updatedAt: at });
      if (record !== stored) changes.push(store(collection, record));
      sent[key] = { at, print: fingerprint(record) };
      rows.push({
        collection,
        id,
        data: record,
        schema: SCHEMA_VERSION,
        updated_at: at,
        deleted: false,
        base,
      });
    }
  }
  for (const [key, at] of Object.entries(state.gone)) {
    if (rows.length === BATCH) break;
    const [collection, id] = split(key);
    const base = state.seen[key];
    // Never sent, already sent, or written again since: nothing to say.
    if (base === undefined || base === at || recordIn(data, collection, id)) continue;
    if (state.refused[key] === at) continue;
    sent[key] = { at, print: fingerprint(null) };
    rows.push({
      collection,
      id,
      data: null,
      schema: SCHEMA_VERSION,
      updated_at: at,
      deleted: true,
      base,
    });
  }
  return { state: { ...state, sent }, changes, rows };
}

/** Takes in what the server said about a batch. */
export function settle(
  state: SyncState,
  data: Data,
  sentRows: readonly SyncWrite[],
  reply: PushResult,
): Step {
  const seen = { ...state.seen };
  const refused = { ...state.refused };
  let { sent, gone } = state;
  const changes: Change[] = [];
  const kept: SyncRow[] = [];
  reply.results.forEach((outcome, i) => {
    const row = sentRows[i]!;
    const key = keyOf(row.collection, row.id);
    if (outcome.result === "kept") return kept.push(outcome);
    sent = without(sent, key);
    if (outcome.result === "refused") return (refused[key] = row.updated_at);
    const at = outcome.updated_at;
    seen[key] = at;
    delete refused[key];
    if (row.deleted) {
      if (gone[key] === row.updated_at) gone = { ...gone, [key]: at };
      return;
    }
    // The server moved a clock that ran ahead. Follow it, unless the person has edited since.
    const mine = recordIn(data, row.collection as CollectionName, row.id);
    if (mine && mine.updatedAt === row.updated_at && at !== row.updated_at)
      changes.push(store(row.collection as CollectionName, { ...mine, updatedAt: at }));
  });
  // Up to date before this push, and nobody else wrote in between: no need to read it back.
  const cursor = reply.before <= state.cursor ? reply.cursor : state.cursor;
  const step = receive({ ...state, cursor, seen, refused, sent, gone }, data, kept, reply.now);
  return { state: step.state, changes: [...changes, ...step.changes] };
}

/**
 * When the app starts. Records the server has given us may be missing here though nobody deleted
 * them (storage was damaged, or a save failed), or may have been unreadable. Then forget having
 * seen them and read everything again.
 */
export function recoverSync(state: SyncState, data: Data): SyncState {
  const missing = Object.keys(state.seen).filter(
    (key) => !(key in state.gone) && !recordIn(data, ...split(key)),
  );
  if (!missing.length && !state.unread) return state;
  const seen = { ...state.seen };
  for (const key of missing) delete seen[key];
  return { ...state, cursor: 0, seen, unread: false };
}

/** Another device runs a newer Clearing, and this one can't read what it wrote. */
export class NewerVersionError extends Error {}

export interface SyncHost {
  server: SyncServer;
  getState(): SyncState;
  setState(state: SyncState): void;
  getData(): Data;
  /** Applies at once and resolves when stored: the app's `commit(changes, { remote: true })`. */
  commit(changes: readonly Change[]): Promise<void>;
  /** Stores the sync state. Called after the records it describes are stored. */
  save(): Promise<void>;
}

/**
 * One full round: read everything new, then send everything changed. Safe to stop at any point and
 * safe to run while the person keeps writing: state and records always change together, between
 * two waits.
 */
export async function runSync({ server, getState, setState, getData, commit, save }: SyncHost) {
  const apply = async ({ state, changes }: Step) => {
    setState(state);
    await commit(changes);
    await save();
  };
  const readable = (rows: readonly SyncRow[]) => {
    if (rows.some((row) => row.schema > SCHEMA_VERSION)) throw new NewerVersionError();
  };

  for (;;) {
    const page = await server.pull(getState().cursor, PAGE);
    readable(page.rows);
    const step = receive(getState(), getData(), page.rows, page.now);
    await apply({ ...step, state: { ...step.state, cursor: page.cursor } });
    if (page.rows.length < PAGE) break;
  }
  // Each round either saves records or takes in a version it hadn't seen, so this ends. The limit
  // is for a server that breaks its promises.
  for (let round = 0; round < 300; round++) {
    const batch = nextBatch(getState(), getData());
    if (!batch.rows.length) return;
    await apply(batch);
    const reply = await server.push(batch.rows);
    readable(reply.results.filter((r) => r.result === "kept"));
    await apply(settle(getState(), getData(), batch.rows, reply));
  }
  throw new Error("Sync did not settle");
}
