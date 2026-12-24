/**
 * The database shape: empty data, defaults, applying changes, and the basic selectors every
 * feature shares. Pure. Feature rules return `Change[]`; the app's store applies and saves them.
 */
import { hash } from "../random";
import type {
  Change,
  CollectionName,
  Collections,
  Data,
  DraftName,
  Glade,
  Id,
  Ms,
  Profile,
  Safety,
  Settings,
} from "../types";

/** Bump when a stored shape changes, and add a step to MIGRATIONS in backup/. */
export const SCHEMA_VERSION = 1;
export const MAIN = "main";

export const COLLECTIONS = [
  "profile",
  "settings",
  "course",
  "pauses",
  "sorts",
  "maybeBoxes",
  "memories",
  "ownWords",
  "reflections",
  "rooms",
  "roomRatings",
  "safety",
  "checkIns",
  "ledger",
  "visits",
  "glade",
  "thankYous",
  "drafts",
] as const satisfies readonly CollectionName[];

/**
 * Never leave the device by themselves, even with sync on: settings describe it, and drafts are half
 * a thought. A copy they save has the drafts, and those of the settings that are about them.
 */
export const DEVICE_ONLY: readonly CollectionName[] = ["settings", "drafts"];

/** Without JavaScript's own names in it, so that a link to /room/constructor finds no room. */
const records = (from?: object): object => Object.assign(Object.create(null) as object, from);

export function emptyData(): Data {
  return Object.fromEntries(COLLECTIONS.map((c) => [c, records()])) as unknown as Data;
}

/** Typed helper so a rule can write `put("pauses", record)`. */
export function put<C extends CollectionName>(collection: C, value: Collections[C]): Change {
  return { collection, id: value.id, value } as Change;
}
export function remove(collection: CollectionName, id: Id): Change {
  return { collection, id, value: null } as Change;
}

/** Applies changes and returns new data. Untouched collections keep their identity. */
export function applyChanges(data: Data, changes: readonly Change[]): Data {
  if (!changes.length) return data;
  const next: Data = { ...data };
  const copied = new Set<CollectionName>();
  for (const { collection, id, value } of changes) {
    if (!copied.has(collection)) {
      (next as Record<CollectionName, unknown>)[collection] = records(next[collection]);
      copied.add(collection);
    }
    const target = next[collection] as Record<Id, unknown>;
    if (value === null) delete target[id];
    else target[id] = value;
  }
  return next;
}

/** All records of a collection, oldest first. */
export function list<C extends CollectionName>(data: Data, collection: C): Collections[C][] {
  return (Object.values(data[collection]) as Collections[C][]).sort(
    (a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1),
  );
}

/* -------------------------------------------------------------------- drafts */

/** Bump when PauseDraft, SortDraft or the check-in's half-done answers change shape. */
export const DRAFT_SHAPE = 3;

export function keepDraft(data: Data, name: DraftName, value: unknown, now: Ms): Change[] {
  const createdAt = data.drafts[name]?.createdAt ?? now;
  return [put("drafts", { id: name, shape: DRAFT_SHAPE, value, createdAt, updatedAt: now })];
}
export function draftOf<T>(data: Data, name: DraftName): T | null {
  const draft = data.drafts[name];
  return draft?.shape === DRAFT_SHAPE ? (draft.value as T) : null;
}
export function dropDraft(data: Data, name: DraftName): Change[] {
  return data.drafts[name] ? [remove("drafts", name)] : [];
}

/* ------------------------------------------------------------------ defaults */

const stamp = { id: MAIN, createdAt: 0, updatedAt: 0 };

export const DEFAULT_PROFILE: Profile = {
  ...stamp,
  audience: "me",
  values: [],
  why: "",
  acquires: [],
  answers: {},
  roadmap: [],
  firstRoomId: null,
  onrampDoneAt: null,
  acknowledgedAt: null,
};
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
export const DEFAULT_SETTINGS: Settings = {
  ...stamp,
  theme: "system",
  textSize: "normal",
  reduceMotion: false,
  haptics: true,
  reminder: { on: false, time: "20:00", weekdays: EVERY_DAY },
  nudge: { on: false, time: "10:00", weekdays: [] },
  discreet: false,
};
export const DEFAULT_SAFETY: Safety = { ...stamp, answers: {}, fixedAt: {} };

/** How many things the glade can ever hold. Fixed on purpose (I5). */
export const GLADE_SPOTS = 5;
export const DEFAULT_GLADE: Glade = {
  ...stamp,
  // The basket is there from the start, so there is something to pass on (B14).
  spots: Array.from({ length: GLADE_SPOTS }, (_, i) => (i === 0 ? "basket" : null)),
  springUntil: null,
  areas: ["glade"],
  flowers: [],
  meal: null,
  salt: "",
};

export const profileOf = (data: Data): Profile => data.profile[MAIN] ?? DEFAULT_PROFILE;
export const settingsOf = (data: Data): Settings => data.settings[MAIN] ?? DEFAULT_SETTINGS;
export const safetyOf = (data: Data): Safety => data.safety[MAIN] ?? DEFAULT_SAFETY;
export const gladeOf = (data: Data): Glade => data.glade[MAIN] ?? DEFAULT_GLADE;

type Singletons = "profile" | "settings" | "safety" | "glade";
const DEFAULTS = {
  profile: DEFAULT_PROFILE,
  settings: DEFAULT_SETTINGS,
  safety: DEFAULT_SAFETY,
  glade: DEFAULT_GLADE,
};

/** A change that edits one of the single records, creating it from its default the first time. */
export function patchMain<C extends Singletons>(
  data: Data,
  collection: C,
  patch: Partial<Collections[C]>,
  now: Ms,
): Change {
  const current = (data[collection][MAIN] ?? DEFAULTS[collection]) as Collections[C];
  return put(collection, {
    ...current,
    ...patch,
    id: MAIN,
    createdAt: current.createdAt || now,
    updatedAt: now,
  } as Collections[C]);
}

/** A sortable id. `entropy` is any random string from the caller; core never makes its own. */
export function makeId(now: Ms, entropy: string): Id {
  return `${now.toString(36)}-${hash(now, entropy).toString(36)}`;
}
