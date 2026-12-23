/**
 * Two versions of one record that were both changed before either device heard of the other.
 * The newer one leads. What it left empty comes from the older one, and lists are joined, so
 * nothing the person wrote on either device is lost.
 */
import { hash } from "../random";
import type { CollectionName, Collections } from "../types";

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
const WHOLE = new Set(["roadmap", "spots"]);
/** Numbers and dates that only ever move forward. */
const FURTHEST = new Set(["furthest", "urgesRidden", "springUntil"]);
/** Answers kept by question: joined, the newer answer first. */
const BY_KEY = new Set(["answers", "fixedAt"]);
/** Free text worth keeping both versions of. */
const JOINED = new Set(["reframe", "learned", "note"]);

function joinLists(newer: unknown[], older: unknown[]): unknown[] {
  const nameOf = (x: unknown) => (isObject(x) && "id" in x ? stable(x.id) : stable(x));
  const have = new Set(newer.map(nameOf));
  return [...newer, ...older.filter((x) => !have.has(nameOf(x)))];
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

export function combineRecords<C extends CollectionName>(
  collection: C,
  newer: Collections[C],
  older: Collections[C],
): Collections[C] {
  const a = newer as unknown as Fields;
  const b = older as unknown as Fields;
  const out: Fields = {};
  for (const key of Object.keys({ ...b, ...a })) out[key] = combineField(key, a[key], b[key]);
  const first = newer.createdAt <= older.createdAt ? a : b;
  out.createdAt = first.createdAt;
  if (collection === "glade") {
    // The nightly draw stays the one this person has always had.
    out.salt = first.salt || out.salt;
    // Two glades that began apart (a new phone, before signing in): keep the one with things in it.
    // The same glade changed twice: the newer one is right, even if everything was passed on.
    const bare = (a.spots as unknown[]).every((spot) => spot === null);
    if (bare && a.createdAt !== b.createdAt) out.spots = b.spots;
  }
  return out as unknown as Collections[C];
}
