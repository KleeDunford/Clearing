/**
 * Saves each record under its own key on this device. AsyncStorage on phones, localStorage in a
 * browser, and memory when a browser blocks storage (the app then says so).
 */
import {
  applyChanges,
  COLLECTIONS,
  emptyData,
  MIGRATIONS,
  readStored,
  SCHEMA_VERSION,
} from "@clearing/core";
import type { Change, CollectionName, Data } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "clearing/r/";
const META_KEY = "clearing/meta";
/** Where the text of a record that couldn't be read goes, when a new one takes its place. */
const ASIDE = "clearing/aside/";

const keyOf = (collection: string, id: string) => `${PREFIX}${collection}/${id}`;

/** What couldn't be read, by key, as it was found. Until something is saved there, it stays there. */
const unread = new Map<string, string>();
export const unreadCount = () => unread.size;

export interface Loaded {
  data: Data;
  /** False when this browser won't keep anything: data lasts until the page closes. */
  durable: boolean;
}

/** The version of the shapes on this device. A device with none yet starts at today's. */
function schemaFrom(meta: string | null, current: number): number {
  if (!meta) return current;
  try {
    const { schema } = JSON.parse(meta) as { schema?: unknown };
    if (Number.isInteger(schema)) return schema as number;
  } catch {
    // Then nothing is known about it, and every step is taken.
  }
  return 1;
}

/** Reads everything, and brings it up to today's shapes first if an older version wrote it. */
export async function loadAll(migrations = MIGRATIONS, current = SCHEMA_VERSION): Promise<Loaded> {
  unread.clear();
  let keys: readonly string[];
  let schema: number;
  try {
    const meta = await AsyncStorage.getItem(META_KEY);
    schema = schemaFrom(meta, current);
    // Also finds out whether this browser keeps anything.
    await AsyncStorage.setItem(META_KEY, meta ?? JSON.stringify({ schema }));
    keys = await AsyncStorage.getAllKeys();
  } catch {
    return { data: emptyData(), durable: false };
  }
  const wanted = keys.filter((k) => k.startsWith(PREFIX));
  const changes: Change[] = [];
  for (let i = 0; i < wanted.length; i += 200) {
    for (const [key, raw] of await AsyncStorage.multiGet(wanted.slice(i, i + 200))) {
      const rest = key.slice(PREFIX.length);
      const slash = rest.indexOf("/");
      const collection = rest.slice(0, slash) as CollectionName;
      try {
        if (!raw || !COLLECTIONS.includes(collection)) throw new Error("unknown record");
        const value = readStored(collection, JSON.parse(raw), schema, migrations, current);
        if (!value) throw new Error("not a record");
        changes.push({ collection, id: rest.slice(slash + 1), value } as Change);
      } catch {
        unread.set(key, raw ?? "");
      }
    }
  }
  // With something unread it waits, and starts again next time: a better step may read it yet.
  if (schema < current && !unread.size) await saveUpgrade(changes, current);
  return { data: applyChanges(emptyData(), changes), durable: true };
}

/** The version goes in last and only with everything else, so half an upgrade is begun again. */
async function saveUpgrade(changes: readonly Change[], current: number): Promise<void> {
  try {
    await saveChanges(changes);
    await AsyncStorage.setItem(META_KEY, JSON.stringify({ schema: current }));
  } catch {
    // Nothing is lost: the next start takes the same steps.
  }
}

export async function saveChanges(changes: readonly Change[]): Promise<void> {
  const last = new Map<string, Change>();
  for (const change of changes) last.set(keyOf(change.collection, change.id), change);
  const sets: [string, string][] = [];
  const gone: string[] = [];
  for (const [key, change] of last) {
    if (change.value === null) gone.push(key);
    else sets.push([key, JSON.stringify(change.value)]);
    const lost = unread.get(key);
    if (lost) sets.push([ASIDE + key.slice(PREFIX.length), lost]);
  }
  if (sets.length) await AsyncStorage.multiSet(sets);
  if (gone.length) await AsyncStorage.multiRemove(gone);
  for (const key of last.keys()) unread.delete(key);
}

/** Deletes every Clearing key, photos included. */
export async function eraseEverything(): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith("clearing"));
  if (keys.length) await AsyncStorage.multiRemove([...keys]);
  unread.clear();
}
