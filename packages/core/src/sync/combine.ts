/**
 * Two versions of one record that were both changed before either device heard of the other.
 * The newer one leads. What it left empty comes from the older one, and lists are joined, so
 * nothing the person wrote on either device is lost.
 */
import { hash } from "../random";
import type { CollectionName, Collections, Glade } from "../types";

type Fields = Record<string, unknown>;

const isObject = (v: unknown): v is Fields =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === "" || (typeof v === "object" && !Object.keys(v).length);

/** The same text for the same value, whatever order its fields are in. */
export function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join()}]`;
  if (!isObject(value)) return JSON.stringify(value) ?? "null";
  const keys = Object.keys(value).filter((k) => value[k] !== undefined);
  return `{${keys
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stable(value[k])}`)
    .join()}}`;
}
/** What a record says, leaving out when it was saved. */
const content = (record: object | null) => stable(record && { ...record, updatedAt: 0 });
export const sameContent = (a: object, b: object) => content(a) === content(b);
export const fingerprint = (record: object | null) => hash(content(record));

/** Lists where the order or the position is the meaning: one version is taken whole. */
const WHOLE = new Set(["roadmap", "settled", "spots"]);
/** Numbers and dates that only ever move forward. */
const FURTHEST = new Set(["furthest", "urgesRidden", "springUntil", "birdsUntil"]);
/** Answers kept by question: joined, the newer answer first. */
const BY_KEY = new Set(["answers", "asked", "fixedAt", "stepsDone"]);
/** Free text worth keeping both versions of. */
const JOINED = new Set(["reframe", "learned", "note"]);

/** Two versions of the same item (a step in a room, a thing that came in) are combined as well. */
function joinLists(newer: unknown[], older: unknown[]): unknown[] {
  const nameOf = (x: unknown) => (isObject(x) && "id" in x ? stable(x.id) : stable(x));
  const left = new Map(older.map((x) => [nameOf(x), x]));
  const joined = newer.map((x) => {
    const same = left.get(nameOf(x));
    left.delete(nameOf(x));
    return isObject(x) && isObject(same) ? combineFields(x, same) : x;
  });
  return [...joined, ...left.values()];
}

function joinText(newer: string, older: string): string {
  if (newer.includes(older)) return newer;
  return older.includes(newer) ? older : `${older}\n${newer}`;
}

function combineField(key: string, newer: unknown, older: unknown): unknown {
  if (isEmpty(newer)) return isEmpty(older) ? newer : older;
  if (isEmpty(older)) return newer;
  if (FURTHEST.has(key)) return (newer as number) > (older as number) ? newer : older;
  if (JOINED.has(key)) return joinText(String(newer), String(older));
  if (BY_KEY.has(key)) return { ...(older as Fields), ...(newer as Fields) };
  if (Array.isArray(newer) && Array.isArray(older) && !WHOLE.has(key))
    return joinLists(newer, older);
  return newer;
}

function combineFields(newer: Fields, older: Fields): Fields {
  const keys = Object.keys({ ...older, ...newer });
  return Object.fromEntries(keys.map((key) => [key, combineField(key, newer[key], older[key])]));
}

export function combineRecords<C extends CollectionName>(
  collection: C,
  newer: Collections[C],
  older: Collections[C],
): Collections[C] {
  const a = newer as unknown as Fields;
  const b = older as unknown as Fields;
  const out = combineFields(a, b);
  const first = newer.createdAt <= older.createdAt ? a : b;
  out.createdAt = first.createdAt;
  if (collection === "glade") {
    // The nightly draw stays the one this person has always had.
    out.salt = first.salt || out.salt;
    // Two glades that began apart (a new phone, before signing in): the older one's things go in the
    // open spots. The same glade changed twice: the newer one is right, or a thing that was passed
    // on would come back.
    if (newer.createdAt !== older.createdAt) {
      const { spots } = newer as Glade;
      const others = (older as Glade).spots.filter((thing) => !spots.includes(thing));
      out.spots = spots.map((thing) => thing ?? others.shift() ?? null);
    }
  }
  return out as unknown as Collections[C];
}
