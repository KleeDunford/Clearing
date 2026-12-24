/**
 * Words typed on a page that isn't one of the flows. They are still there after the phone's Back, a
 * reload or a closed app, until they are saved or the person starts over. They are kept with the
 * other drafts: on this device and in a copy they save, never online, and gone with "Erase everything".
 *
 *   const [thought, setThought, draft] = useDraft("notebook:reframe:new", { text: "", belief: null });
 *
 *   <LeftHere draft={draft} />                                   says it, when something came back
 *   setThought({ ...thought, text });                            as with useState
 *   void draft.save(addOwnWords(store.getData(), thought, now()));    saved, and the draft is let go
 *
 * One page has one draft. Give everything on it one name and one object, and put the id of a record
 * in the name: "room:<id>". `start` is how the page is before anybody types: empty, or the record
 * as it is now. Only what differs from it is a draft, field by field, so a record that is changed
 * somewhere else meanwhile (another tab, a second page) shows and keeps that change.
 */
import { draftOf, dropDraft, keepDraft } from "@clearing/core";
import type { Change, DraftName } from "@clearing/core";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AppState, Platform } from "react-native";
import { now } from "@/services/clock";
import { store } from "./store";

export interface PageDraft<T = unknown> {
  /** Typed another time, and here again. False once it is saved or they started over. */
  back: boolean;
  /** Something on the page isn't saved. */
  changed: boolean;
  /** What differs from the start. For an object, only the fields that do. */
  edits: Partial<T>;
  /** Saves these changes and lets go of the draft, in one. What is on the page stays as it is. */
  save(changes: readonly Change[]): Promise<void>;
  /** They don't want it: the page is as it was at the start. What this returns puts it back. */
  drop(): () => void;
}

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** What of `value` differs from the start, or undefined. */
function differs<T>(start: T, value: T): Partial<T> | undefined {
  if (!isFields(start) || !isFields(value))
    return same(start, value) ? undefined : (value as Partial<T>);
  const edits = Object.entries(value).filter(([key, part]) => !same(start[key], part));
  return edits.length ? (Object.fromEntries(edits) as Partial<T>) : undefined;
}
const withEdits = <T>(start: T, edits: Partial<T> | undefined): T =>
  edits === undefined ? start : isFields(start) ? { ...start, ...edits } : (edits as T);

/** A page can have other fields by the time it is opened again, and a copy can hold anything. */
function fits<T>(start: T, kept: unknown): Partial<T> | undefined {
  if (!isFields(start)) return typeof kept === typeof start ? (kept as Partial<T>) : undefined;
  if (!isFields(kept)) return undefined;
  const isLike = (part: unknown, was: unknown) =>
    part === null ||
    was === null ||
    (typeof part === typeof was && isFields(part) === isFields(was));
  const known = Object.entries(kept).filter(
    ([key, part]) => key in start && isLike(part, start[key]),
  );
  return Object.fromEntries(known) as Partial<T>;
}

const nameOf = (page: string): DraftName => `words:${page}`;

/** Long enough to be between two words, short enough that a dead battery loses none of them. */
const PAUSE = 500;

type Kept<T> = [value: T, set: (next: T | ((value: T) => T)) => void, draft: PageDraft<T>];

export function useDraft(page: string, start: string): Kept<string>;
export function useDraft<T extends object>(page: string, start: T): Kept<T>;
export function useDraft<T extends string | object>(page: string, start: T): Kept<T> {
  const name = nameOf(page);
  const [edits, setEdits] = useState(() => {
    const kept = fits(start, draftOf(store.getData(), name));
    return kept === undefined ? undefined : differs(start, withEdits(start, kept));
  });
  const [back, setBack] = useState(edits !== undefined);
  // `waits`: something has been typed since it was last kept.
  const latest = useRef({ start, edits, waits: false });
  useLayoutEffect(() => {
    latest.current.start = start;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const keep = useCallback(() => {
    clearTimeout(timer.current);
    if (!latest.current.waits) return;
    latest.current.waits = false;
    const { edits: typed } = latest.current;
    const data = store.getData();
    void store.commit(
      typed === undefined ? dropDraft(data, name) : keepDraft(data, name, typed, now()),
    );
  }, [name]);

  // Leaving the app can be the last thing it hears, and so can closing or reloading a tab.
  useEffect(() => {
    const away = AppState.addEventListener("change", (state) => state !== "active" && keep());
    if (Platform.OS === "web") window.addEventListener("pagehide", keep);
    return () => {
      away.remove();
      if (Platform.OS === "web") window.removeEventListener("pagehide", keep);
      keep();
    };
  }, [keep]);

  const put = useCallback(
    (next: Partial<T> | undefined) => {
      Object.assign(latest.current, { edits: next, waits: true });
      setEdits(next);
      clearTimeout(timer.current);
      timer.current = setTimeout(keep, PAUSE);
    },
    [keep],
  );
  const set = useCallback(
    (next: T | ((value: T) => T)) => {
      const { start: from, edits: typed } = latest.current;
      put(differs(from, typeof next === "function" ? next(withEdits(from, typed)) : next));
    },
    [put],
  );
  const save = useCallback(
    (changes: readonly Change[]) => {
      clearTimeout(timer.current);
      latest.current.waits = false;
      setBack(false);
      return store.commit([...changes, ...dropDraft(store.getData(), name)]);
    },
    [name],
  );
  const drop = useCallback(() => {
    const { edits: typed } = latest.current;
    setBack(false);
    put(undefined);
    keep();
    return () => put(typed);
  }, [put, keep]);

  const value = withEdits(start, edits);
  const unsaved = differs(start, value);
  return [
    value,
    set,
    { back, changed: unsaved !== undefined, edits: unsaved ?? ({} as Partial<T>), save, drop },
  ];
}

/** Whether something typed on that page still waits there, for the button that leads to it. */
export const useIsLeft = (page: string) =>
  useSyncExternalStore(store.subscribe, () => !!store.getData().drafts[nameOf(page)]);
