/**
 * Two lives of one person that began apart: the one in a backup file, and the one on this device.
 * Most often this is a new phone, where the welcome was answered or skipped before the file was
 * brought in. Then the old life leads, and what they have just answered is added to it.
 */
import { COLLECTIONS, DEVICE_ONLY, list, MAIN, put, remove } from "../data";
import { hash } from "../random";
import { openOnramp, withoutOnramp } from "../roadmap";
import { combineRecords } from "../sync/combine";
import { daysBetween, journalDateFor } from "../time";
import type { Change, CollectionName, Collections, Data, Id, Ms, Profile, Room } from "../types";

type Records = { readonly [C in CollectionName]?: Collections[C][] };

/** What this device has: nothing, a fresh start, or days of its own. */
export type Start = "empty" | "new" | "lived";

/** A guess (P11): this long after the welcome, a phone counts as only just set up. */
const JUST_SET_UP_DAYS = 3;

const began = (p: Profile) => p.onrampDoneAt ?? p.createdAt;

export function startOf(data: Data, records: Records, now: Ms): Start {
  const portable = COLLECTIONS.filter((c) => !DEVICE_ONLY.includes(c));
  if (portable.every((c) => !Object.keys(data[c]).length)) return "empty";
  const ours = data.profile[MAIN];
  const theirs = records.profile?.[0];
  // A file from someone who never got through the welcome holds no order and no plan to lead with.
  if (!ours || !theirs || theirs.onrampDoneAt === null || began(theirs) >= began(ours))
    return "lived";
  const days = daysBetween(journalDateFor(began(ours)), journalDateFor(now));
  return days < JUST_SET_UP_DAYS ? "new" : "lived";
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Each room here that is also in the file, under another id. */
function sameRooms(data: Data, records: Records, start: Start): [Room, Room][] {
  const theirs = records.rooms ?? [];
  const left = theirs.filter((t) => !data.rooms[t.id]);
  return list(data, "rooms").flatMap((ours): [Room, Room][] => {
    if (theirs.some((t) => t.id === ours.id)) return [];
    const alike = left.filter((t) => t.kind === ours.kind);
    const found =
      alike.find((t) => same(t.name, ours.name)) ??
      // The bedroom from tonight's welcome is the one bedroom they had, whatever they called it.
      (start === "new" && ours.kind !== "other" && alike.length === 1 ? alike[0] : undefined);
    if (!found) return [];
    left.splice(left.indexOf(found), 1);
    return [[ours, found]];
  });
}

/** One room out of two, under the id it has in the file. */
function oneRoom(ours: Room, theirs: Room, start: Start, now: Ms): Room {
  const isDone = (s: Room["steps"][number]) => s.doneAt !== null;
  const mine: Room = {
    ...ours,
    id: theirs.id,
    // A step that is on both lists is one step.
    steps: ours.steps.map((step) => {
      const twin = theirs.steps.find((t) => same(t.text, step.text) && isDone(t) === isDone(step));
      return twin ? { ...step, id: twin.id } : step;
    }),
  };
  const theirsLeads =
    start === "new" || (theirs.updatedAt <= now && theirs.updatedAt > ours.updatedAt);
  return {
    ...(theirsLeads
      ? combineRecords("rooms", theirs, mine)
      : combineRecords("rooms", mine, theirs)),
    // In use on either side means in use.
    archived: ours.archived && theirs.archived,
    updatedAt: Math.max(now, ours.updatedAt + 1),
  };
}

export interface Joined {
  /** What has to change here before the file's records are added one by one. */
  changes: Change[];
  /** Rooms of the file that these changes have dealt with. */
  rooms: ReadonlySet<Id>;
  /** What they wrote about their hopes, on both sides. One of each two may have to give way. */
  lines: string[];
}

export function joinLives(data: Data, records: Records, start: Start, now: Ms): Joined {
  if (start === "empty") return { changes: [], rooms: new Set(), lines: [] };
  const pairs = sameRooms(data, records, start);
  return {
    changes: [
      ...pairs.flatMap(([ours, theirs]) => [
        remove("rooms", ours.id),
        put("rooms", oneRoom(ours, theirs, start, now)),
      ]),
      ...(start === "new" ? afterTheirs(data, records, pairs) : []),
      ...pointTo(data, new Map(pairs.map(([ours, theirs]) => [ours.id, theirs.id]))),
      ...apartSorts(data, records),
    ],
    rooms: new Set(pairs.map(([, theirs]) => theirs.id)),
    lines: [...hopes(data, records), ...pairs.flatMap((pair) => pair.map((room) => room.purpose))],
  };
}

/** A room that is only here goes to the end of the list they had. */
function afterTheirs(data: Data, records: Records, pairs: readonly [Room, Room][]): Change[] {
  const last = Math.max(-1, ...(records.rooms ?? []).map((r) => r.order));
  const known = new Set([
    ...pairs.map(([ours]) => ours.id),
    ...(records.rooms ?? []).map((r) => r.id),
  ]);
  return list(data, "rooms")
    .filter((r) => !known.has(r.id))
    .sort((a, b) => a.order - b.order)
    .map((r, i) => put("rooms", { ...r, order: last + 1 + i }));
}

/** Everything here that named a room by its old id. */
function pointTo(data: Data, moved: ReadonlyMap<Id, Id>): Change[] {
  if (!moved.size) return [];
  const changes: Change[] = [];
  for (const r of list(data, "roomRatings")) {
    const roomId = moved.get(r.roomId);
    if (!roomId) continue;
    changes.push(remove("roomRatings", r.id));
    changes.push(put("roomRatings", { ...r, id: `${roomId}:${r.journalDate}`, roomId }));
  }
  for (const s of list(data, "sorts")) {
    const roomId = moved.get(s.roomId ?? "");
    if (roomId) changes.push(put("sorts", { ...s, roomId }));
  }
  const profile = data.profile[MAIN];
  const first = moved.get(profile?.firstRoomId ?? "");
  if (profile && first) changes.push(put("profile", { ...profile, firstRoomId: first }));
  const glade = data.glade[MAIN];
  if (glade?.roomsRewarded) {
    const roomsRewarded = glade.roomsRewarded.map((mark) => {
      const at = mark.lastIndexOf(":");
      return `${moved.get(mark.slice(0, at)) ?? mark.slice(0, at)}${mark.slice(at)}`;
    });
    changes.push(put("glade", { ...glade, roomsRewarded }));
  }
  return changes;
}

/**
 * The small try in the welcome has the same id on every phone. Two tries are two sessions, not two
 * versions of one, so the one made here moves over.
 */
function apartSorts(data: Data, records: Records): Change[] {
  const changes: Change[] = [];
  for (const theirs of records.sorts ?? []) {
    const ours = data.sorts[theirs.id];
    if (!ours || ours.createdAt === theirs.createdAt) continue;
    const id = `${ours.id}:${ours.createdAt}`;
    const to = (sortId: Id | null) => (sortId === ours.id ? id : sortId);
    changes.push(remove("sorts", ours.id), put("sorts", { ...ours, id }));
    for (const r of list(data, "reflections"))
      if (r.sortIds.includes(ours.id) || r.wentOut.some((w) => w.sortId === ours.id))
        changes.push(
          put("reflections", {
            ...r,
            sortIds: r.sortIds.map((s) => to(s)!),
            wentOut: r.wentOut.map((w) => ({ ...w, sortId: to(w.sortId) })),
          }),
        );
    for (const box of list(data, "maybeBoxes"))
      if (box.sortId === ours.id) changes.push(put("maybeBoxes", { ...box, sortId: id }));
  }
  return changes;
}

/** What each side said a clear room is for, also in a welcome that was left half-way. */
function hopes(data: Data, records: Records): string[] {
  const ours = data.profile[MAIN];
  const theirs = records.profile?.[0];
  if (!ours || !theirs || ours.createdAt === theirs.createdAt) return [];
  const draft = ours.onrampDoneAt === null ? openOnramp(data) : null;
  return [ours.why, theirs.why, draft?.why ?? "", draft?.room?.purpose ?? ""];
}

/** A line that is nowhere else after the two lives are joined goes in the notebook. */
export function keepLines(lines: readonly string[], after: Data, now: Ms): Change[] {
  const profile = after.profile[MAIN];
  const kept = [
    ...(profile ? [profile.why, ...profile.values] : []),
    ...list(after, "rooms").map((r) => r.purpose),
    ...list(after, "ownWords").map((w) => w.text),
  ];
  const changes: Change[] = [];
  for (const line of lines) {
    const text = line.trim();
    if (!text || kept.some((k) => same(k, text))) continue;
    kept.push(text);
    const stamp = { id: `hope-${hash(text).toString(36)}`, createdAt: now, updatedAt: now };
    changes.push(put("ownWords", { ...stamp, kind: "reframe", text, belief: null }));
  }
  return changes;
}

/** The profile without a welcome that was left half-way, or null when there is none in it. */
function welcomeOver(profile: Profile): Profile | null {
  const answers = withoutOnramp(profile.answers);
  const same = Object.keys(answers).length === Object.keys(profile.answers).length;
  return same ? null : { ...profile, answers };
}

/** A welcome that was left half-way is over once the old answers are back. */
export function endWelcome(before: Data, after: Data): Change[] {
  const profile = after.profile[MAIN];
  if (!profile || profile.onrampDoneAt === null || before.profile[MAIN]?.onrampDoneAt !== null)
    return [];
  const over = welcomeOver(profile);
  return over ? [put("profile", over)] : [];
}

/** The file's profile as it joins ours. A half-way welcome in it is over when ours is done. */
export const joinsAs = (ours: Profile | undefined, theirs: Profile): Profile =>
  ours && (ours.onrampDoneAt ?? theirs.onrampDoneAt) !== null
    ? (welcomeOver(theirs) ?? theirs)
    : theirs;
