/**
 * Saves each record under its own key on this device. AsyncStorage on phones, localStorage in a
 * browser, and memory when a browser blocks storage (the app then says so).
 */
import {
  applyChanges,
  COLLECTIONS,
  emptyData,
  MIGRATIONS,
  readRecord,
  SCHEMA_VERSION,
} from "@clearing/core";
import type { Change, CollectionName, Data } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const PREFIX = "clearing/r/";
/** Copies of records that couldn't be read, in case a later version of the app can. */
const ASIDE = "clearing/unread/";
/** Always there once the app has started, and gone only when everything is erased. */
export const META_KEY = "clearing/meta";

const keyOf = (collection: string, id: string) => `${PREFIX}${collection}/${id}`;
function placeOf(key: string): { collection: CollectionName; id: string } | null {
  const rest = key.slice(PREFIX.length);
  const slash = rest.indexOf("/");
  const collection = COLLECTIONS.find((c) => c === rest.slice(0, slash));
  return key.startsWith(PREFIX) && collection ? { collection, id: rest.slice(slash + 1) } : null;
}

/** The keys that couldn't be read as records, until something else is saved there. */
const unread = new Set<string>();
export const unreadCount = () => unread.size;

export interface Loaded {
  data: Data;
  /** False when this browser won't keep anything: data lasts until the page closes. */
  durable: boolean;
}

/** Reads everything, and brings it up to today's shapes first if an older version wrote it. */
export async function loadAll(migrations = MIGRATIONS, current = SCHEMA_VERSION): Promise<Loaded> {
  unread.clear();
  let wanted: string[];
  try {
    wanted = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
  } catch {
    return { data: emptyData(), durable: false };
  }
  const savedBy = await savedSchema();
  const changes: Change[] = [];
  const aside: [string, string][] = [];
  for (const [key, raw] of await readKeys(wanted)) {
    const change = read(key, raw, savedBy, migrations, current);
    if (change) changes.push(change);
    else {
      unread.add(key);
      if (raw) aside.push([ASIDE + key.slice(PREFIX.length), raw]);
    }
  }
  let saves = true;
  try {
    // The version is written last, and never goes down: until every record has its new shape, the
    // next start does this again. A better step may read then what this one couldn't.
    if (savedBy < current) await saveChanges(changes);
    const schema = unread.size ? savedBy : Math.max(savedBy, current);
    await AsyncStorage.setItem(META_KEY, JSON.stringify({ schema }));
    // A new record may take the place of one that can't be read, such as the glade.
    if (aside.length) await AsyncStorage.multiSet(aside);
  } catch {
    saves = false;
  }
  return {
    data: applyChanges(emptyData(), changes),
    // A full phone still shows what it has. Each save then says that it didn't work.
    durable: saves || wanted.length > 0,
  };
}

/** The SCHEMA_VERSION that wrote what is here. */
async function savedSchema(): Promise<number> {
  try {
    const { schema } = JSON.parse((await AsyncStorage.getItem(META_KEY)) ?? "{}");
    return Number.isInteger(schema) && schema > 0 ? schema : 1;
  } catch {
    return 1;
  }
}

/** One value that can't be fetched mustn't take the others with it. */
async function readKeys(keys: readonly string[]): Promise<(readonly [string, string | null])[]> {
  const pairs: (readonly [string, string | null])[] = [];
  for (let i = 0; i < keys.length; i += 200) {
    const some = keys.slice(i, i + 200);
    try {
      pairs.push(...(await AsyncStorage.multiGet(some)));
    } catch {
      for (const key of some)
        pairs.push([key, await AsyncStorage.getItem(key).catch(() => null)] as const);
    }
  }
  return pairs;
}

/** Null when it isn't a record this app can use: showing it would crash a screen, every time. */
function read(
  key: string,
  raw: string | null,
  schema: number,
  migrations = MIGRATIONS,
  current = SCHEMA_VERSION,
): Change | null {
  const place = placeOf(key);
  if (!place || !raw) return null;
  try {
    const value = JSON.parse(raw);
    if (value?.id !== place.id) return null;
    // A draft says for itself which shape it has: see draftOf.
    const record =
      place.collection === "drafts"
        ? value
        : readRecord(place.collection, value, schema, migrations, current);
    return record && ({ ...place, value: record } as Change);
  } catch {
    return null;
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
  }
  if (sets.length) await AsyncStorage.multiSet(sets);
  if (gone.length) await AsyncStorage.multiRemove(gone);
  for (const key of last.keys()) unread.delete(key);
}

/**
 * In a browser, hears what another tab saves, so that two open tabs don't undo each other. The
 * browser tells every tab but the one that saved.
 */
export function onOtherTab(listener: (change: Change) => void) {
  if (Platform.OS !== "web" || typeof window === "undefined") return;
  window.addEventListener("storage", ({ key }) => {
    const place = key && placeOf(key);
    if (!place) return;
    // What is there now, not what was there when the message was sent: this tab may have saved since.
    const raw = window.localStorage.getItem(key);
    const change = raw ? read(key, raw, SCHEMA_VERSION) : ({ ...place, value: null } as Change);
    if (change) listener(change);
  });
}

/** Deletes every Clearing key, photos included. */
export async function eraseEverything(): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith("clearing"));
  if (keys.length) await AsyncStorage.multiRemove([...keys]);
  unread.clear();
}
