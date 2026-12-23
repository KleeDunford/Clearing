/**
 * Saves each record under its own key on this device. AsyncStorage on phones, localStorage in a
 * browser, and memory when a browser blocks storage (the app then says so).
 */
import { applyChanges, COLLECTIONS, emptyData, SCHEMA_VERSION } from "@clearing/core";
import type { Change, CollectionName, Data } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "clearing/r/";
/** Always there once the app has started, and gone only when everything is erased. */
export const META_KEY = "clearing/meta";

const keyOf = (collection: string, id: string) => `${PREFIX}${collection}/${id}`;

export interface Loaded {
  data: Data;
  /** False when this browser won't keep anything: data lasts until the page closes. */
  durable: boolean;
  /** Keys that could not be read as records. They are left in place, never deleted. */
  unreadable: string[];
}

export async function loadAll(): Promise<Loaded> {
  let keys: readonly string[];
  try {
    await AsyncStorage.setItem(META_KEY, JSON.stringify({ schema: SCHEMA_VERSION }));
    keys = await AsyncStorage.getAllKeys();
  } catch {
    return { data: emptyData(), durable: false, unreadable: [] };
  }
  const wanted = keys.filter((k) => k.startsWith(PREFIX));
  const changes: Change[] = [];
  const unreadable: string[] = [];
  for (let i = 0; i < wanted.length; i += 200) {
    for (const [key, raw] of await AsyncStorage.multiGet(wanted.slice(i, i + 200))) {
      const rest = key.slice(PREFIX.length);
      const slash = rest.indexOf("/");
      const collection = rest.slice(0, slash) as CollectionName;
      try {
        if (!raw || !COLLECTIONS.includes(collection)) throw new Error("unknown record");
        const value = JSON.parse(raw);
        if (typeof value?.id !== "string") throw new Error("no id");
        changes.push({ collection, id: rest.slice(slash + 1), value } as Change);
      } catch {
        unreadable.push(key);
      }
    }
  }
  return { data: applyChanges(emptyData(), changes), durable: true, unreadable };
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
}

/** Deletes every Clearing key, photos included. */
export async function eraseEverything(): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith("clearing"));
  if (keys.length) await AsyncStorage.multiRemove([...keys]);
}
