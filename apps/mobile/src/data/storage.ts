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

/** What is under META_KEY. */
interface Meta {
  /** The SCHEMA_VERSION of what is here. */
  schema: number;
  /** The keys that couldn't be read as records, each with the version that wrote it. */
  unread?: Record<string, number>;
}
let meta: Meta = { schema: SCHEMA_VERSION };
/** How many records couldn't be read, until something else is saved there. */
export const unreadCount = () => Object.keys(meta.unread ?? {}).length;

export interface Loaded {
  data: Data;
  /** False when this browser won't keep anything: data lasts until the page closes. */
  durable: boolean;
}

/** Reads everything, and brings it up to today's shapes first if an older version wrote it. */
export async function loadAll(migrations = MIGRATIONS, current = SCHEMA_VERSION): Promise<Loaded> {
  meta = { schema: current };
  let wanted: string[];
  try {
    wanted = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
  } catch {
    return { data: emptyData(), durable: false };
  }
  const before = await savedMeta();
  const changes: Change[] = [];
  const older: Change[] = [];
  const unread: [string, number][] = [];
  for (const [key, raw] of await readKeys(wanted)) {
    // Kept for each that can't be read: a step made for its version mustn't meet a later one.
    const version = before.unread?.[key] ?? before.schema;
    const change = read(key, raw, version, migrations, current);
    if (change) {
      changes.push(change);
      if (version < current) older.push(change);
    } else unread.push([key, version]);
  }
  // The version goes up once every record has its new shape, so that a start that was cut short is
  // done again. It never goes down: an older copy of the app may still be open in a tab.
  meta = { schema: before.schema };
  if (unread.length) meta.unread = Object.fromEntries(unread);
  let saves = true;
  try {
    await saveChanges(older);
    meta.schema = Math.max(before.schema, current);
    await saveMeta();
  } catch {
    saves = false;
  }
  return {
    data: applyChanges(emptyData(), changes),
    // A full phone still shows what it has. Each save then says that it didn't work.
    durable: saves || wanted.length > 0,
  };
}

async function savedMeta(): Promise<Meta> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(META_KEY)) ?? "{}") as Meta;
    return Number.isInteger(saved.schema) && saved.schema > 0 ? saved : { schema: 1 };
  } catch {
    return { schema: 1 };
  }
}
const saveMeta = () => AsyncStorage.setItem(META_KEY, JSON.stringify(meta));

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
  const over = [...last.keys()].filter((key) => meta.unread && key in meta.unread);
  for (const key of over) await putAside(key);
  if (sets.length) await AsyncStorage.multiSet(sets);
  if (gone.length) await AsyncStorage.multiRemove(gone);
  if (!over.length) return;
  for (const key of over) delete meta.unread![key];
  if (!unreadCount()) delete meta.unread;
  await saveMeta();
}

/** A copy of what can't be read, before something new takes its place. The first copy stays. */
async function putAside(key: string) {
  const copy = ASIDE + key.slice(PREFIX.length);
  const raw = await AsyncStorage.getItem(key).catch(() => null);
  if (raw && !(await AsyncStorage.getItem(copy))) await AsyncStorage.setItem(copy, raw);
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
  delete meta.unread;
}
