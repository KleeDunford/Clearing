/**
 * The glade, which the app calls "The woods": the reward for looking back on the day. Visitors come for
 * the water and stay a little longer when there is room. Hosting, not owning (I5).
 *
 * Every reward is content-blind: it depends on that something was done, never on what (I1, I4).
 * Every rule can be called twice and pays once. Nothing is ever taken away for being away (I3).
 */
import { gladeOf, list, patchMain, profileOf, put } from "../data";
import { draw, hash } from "../random";
import { addDays, daysBetween, journalDateFor } from "../time";
import type {
  AreaId,
  Change,
  Data,
  DateKey,
  Glade,
  Ms,
  ThankYou,
  ThingId,
  Visit,
  VisitorId,
} from "../types";
import {
  earnJournalDay,
  earnPracticeDays,
  giftGiven,
  giftOf,
  giftsDue,
  journalDays,
  seedBalance,
  spend,
} from "./seeds";
import {
  BIRD_DAYS,
  BLOOM_DAYS,
  FLOWERS,
  MOST_HERE,
  NOT_FOR_DINNER,
  NOTE_DAYS,
  PARTS,
  PRICES,
  SELF_SOWN_REST_DAYS,
  VISITOR_NAMES,
  VISITORS,
  type FlowerName,
  type PartName,
  type VisitorName,
} from "./tables";
import { chaptersHeard, drawVisits, latestArrivals } from "./visits";

export {
  BIRD_DAYS,
  BLOOM_DAYS,
  FLOWERS,
  NOTE_DAYS,
  PARTS,
  PRICES,
  THINGS,
  TIN,
  VISITOR_NAMES,
  VISITORS,
} from "./tables";
export type { FlowerName, PartName, ThingName, VisitorName } from "./tables";
export { journalDays, seedBalance } from "./seeds";
export { chaptersHeard } from "./visits";

/* ------------------------------------------------------- what comes by itself */

/** Planted tomorrow happens too: someone flew west after planting them. */
function inBloom(glade: Glade, today: DateKey): Glade["flowers"] {
  const out = glade.flowers.filter((f) => f.plantedOn <= addDays(today, 1) && f.until >= today);
  // Two devices can have planted the same kind. It is one patch, and the later date holds.
  return out.filter(
    (f, i) =>
      !out.some(
        (o, j) => o.kind === f.kind && (o.until > f.until || (o.until === f.until && j < i)),
      ),
  );
}

const planted = (glade: Glade, kind: string, today: DateKey): Glade => ({
  ...glade,
  flowers: [
    ...inBloom(glade, today).filter((f) => f.kind !== kind),
    { kind, plantedOn: today, until: addDays(today, BLOOM_DAYS) },
  ],
});

/** Flowers nobody planted: a kind that isn't out, or two more weeks for the patch nearest its end. */
function sow(glade: Glade, today: DateKey): Glade {
  const out = inBloom(glade, today);
  const free = FLOWERS.filter((kind) => !out.some((f) => f.kind === kind));
  const kind =
    free[Math.floor(draw(glade.salt, today, "flowers") * free.length)] ??
    [...out].sort((a, b) => (a.until < b.until ? -1 : 1))[0]!.kind;
  return planted(glade, kind, today);
}

/** Seeds with no room in the tin: flowers, while there is a kind that isn't out, a patch at a time. */
function sowWhatIsOver(glade: Glade, today: DateKey): Glade {
  const out = inBloom(glade, today);
  const resting = out.some((f) => daysBetween(f.plantedOn, today) < SELF_SOWN_REST_DAYS);
  return resting || out.length === FLOWERS.length ? glade : sow(glade, today);
}

const nextClosedPart = (areas: readonly AreaId[]) => PARTS.find((p) => !areas.includes(p));

/**
 * What the woods give without being asked: the next path, then flowers of a kind that isn't out, then
 * the small birds. Something new to see each time, for as long as there is anything new. With all of
 * it out there already, the flowers nearest their end stay two weeks longer, and nobody announces it.
 */
function gift(glade: Glade, today: DateKey): Glade {
  const part = nextClosedPart(glade.areas);
  if (part) return { ...glade, areas: [...glade.areas, part] };
  if (inBloom(glade, today).length === FLOWERS.length && birdsHere(glade, today) === null)
    return { ...glade, birdsUntil: addDays(today, BIRD_DAYS) };
  return sow(glade, today);
}

/* ----------------------------------------------------------------- earning */

/**
 * Pays a journal date once, refills the spring, and draws the night's visitors. `writtenAt` is for a
 * look-back that was left unfinished, and saved by itself when its day had closed.
 */
export function rewardReflection(data: Data, date: DateKey, now: Ms, writtenAt = now): Change[] {
  const today = journalDateFor(now);
  const written = journalDateFor(writtenAt);
  if (date !== written && date !== addDays(written, -1)) return [];
  if (data.ledger[`jg:${date}`]) return [];

  const old = gladeOf(data);
  // Filling in yesterday after today keeps the later date. So does an evening written before a
  // flight west, where the same date comes round again. Nothing later than that is kept: it would
  // come from a clock that was once set ahead.
  const full = addDays(date, 1);
  const kept = old.springUntil !== null && old.springUntil <= addDays(today, 2);
  let glade: Glade = {
    ...old,
    springUntil: kept && old.springUntil! > full ? old.springUntil : full,
    // From records that are already saved, so trying again after a failed save gives the same wood.
    salt:
      old.salt ||
      hash(date, profileOf(data).createdAt, data.reflections[date]?.createdAt ?? now).toString(36),
  };
  const gifts = giftsDue(data, journalDays(data) + 1);
  for (let i = 0; i < gifts.length; i++) glade = gift(glade, today);
  const { changes, over } = earnJournalDay(data, date, now);
  if (over) glade = sowWhatIsOver(glade, today);
  return [
    ...changes,
    ...gifts.map((at) => giftGiven(at, now)),
    ...drawVisits(data, glade, date, now).map((v) => put("visits", v)),
    patchMain(data, "glade", { ...glade, meal: null }, now),
  ];
}

/** One seed for a day with a Pause or a Sort session in it. Call it after each is saved. */
export function rewardPractice(data: Data, now: Ms): Change[] {
  const { changes, over } = earnPracticeDays(data, now);
  const { flowers } = gladeOf(data);
  const glade = over ? sowWhatIsOver(gladeOf(data), journalDateFor(now)) : null;
  return glade && glade.flowers !== flowers
    ? [...changes, patchMain(data, "glade", { flowers: glade.flowers }, now)]
    : changes;
}

/**
 * A gift each time a room is rated better than its earlier best (I6). A day's last rating is the
 * one that counts, so correcting a slip of the finger opens nothing.
 */
export function rewardRoomBetter(data: Data, now: Ms): Change[] {
  let glade = gladeOf(data);
  const before = glade.roomsRewarded ?? [];
  const rewarded = [...before];
  const byRoom = new Map<string, Map<DateKey, number>>();
  for (const r of list(data, "roomRatings")) {
    const days = byRoom.get(r.roomId) ?? new Map<DateKey, number>();
    byRoom.set(r.roomId, days.set(r.journalDate, r.use));
  }
  for (const [roomId, days] of byRoom) {
    let best: number | null = null;
    for (const [date, use] of [...days].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const key = `${roomId}:${date}`;
      if (best !== null && use > best && !rewarded.includes(key)) {
        glade = gift(glade, journalDateFor(now));
        rewarded.push(key);
      }
      best = Math.max(best ?? 0, use);
    }
  }
  if (rewarded.length === before.length) return [];
  const { areas, flowers, birdsUntil = null } = glade;
  return [patchMain(data, "glade", { areas, flowers, birdsUntil, roomsRewarded: rewarded }, now)];
}

/** Seeds are left out: they are for doing something with, and no page counts them. */
export interface RewardSummary {
  springFilled: boolean;
  /** Who came, the one with a story first. */
  visitors: VisitorId[];
  /** How many evenings that makes in all, when it is one that brings a gift. */
  evenings: number | null;
  /** Paths that opened, flowers of a kind that wasn't out, and small birds, all by themselves. */
  parts: AreaId[];
  flowers: string[];
  birds: boolean;
}
/** What a reward changed, for the one line at the end of a flow. Words: content/glade. */
export function rewardSummary(before: Data, after: Data): RewardSummary {
  const earned = list(after, "ledger").filter((e) => !before.ledger[e.id] && e.amount >= 0);
  const [was, is] = [gladeOf(before), gladeOf(after)];
  const evenings = earned.flatMap((e) => giftOf(e) ?? []);
  return {
    springFilled: is.springUntil !== was.springUntil,
    visitors: storyFirst(list(after, "visits").filter((v) => !before.visits[v.id])).map(
      (v) => v.visitorId,
    ),
    evenings: evenings.length ? Math.max(...evenings) : null,
    parts: is.areas.filter((a) => !was.areas.includes(a)),
    // Flowers that were still out when more of the same came are nothing new to look at.
    flowers: is.flowers
      .filter((f) => !was.flowers.includes(f))
      .filter((f) => !inBloom(was, f.plantedOn).some((old) => old.kind === f.kind))
      .map((f) => f.kind),
    birds: (is.birdsUntil ?? "") > (was.birdsUntil ?? ""),
  };
}

/* ---------------------------------------------------- things: take, pass on */

export type OfferAnswer = "accept" | "decline" | "passOn";
export interface OpenOffer {
  kind: "gives" | "asks";
  thingId: ThingId;
  /** What they can answer now. "decline" is always there. */
  answers: OfferAnswer[];
  /** A thing is offered and every spot is taken: pass something on first, or say no. */
  needsSpot: boolean;
  /** How many things this visitor has offered before. A second present has its own speech. */
  before: number;
}
/** The question a visit still carries, or null when there is none or it has been answered. */
export function openOffer(data: Data, visit: Visit): OpenOffer | null {
  if (!visit.offer || visit.offerResult) return null;
  const { kind, thingId } = visit.offer;
  const { spots } = gladeOf(data);
  // Something else settled it: the thing asked for has gone, or the thing offered is here already.
  if (spots.includes(thingId) !== (kind === "asks")) return null;
  const needsSpot = kind === "gives" && !spots.includes(null);
  const yes: OfferAnswer[] = kind === "asks" ? ["passOn"] : needsSpot ? [] : ["accept"];
  const before = list(data, "visits").filter(
    (v) =>
      v.visitorId === visit.visitorId &&
      v.offer?.kind === "gives" &&
      v.id !== visit.id &&
      (v.seenAt !== null || !!v.offerResult),
  ).length;
  return { kind, thingId, answers: [...yes, "decline"], needsSpot, before };
}

function thankYou(visitorId: VisitorId, thingId: ThingId, text: string, now: Ms): Change {
  const journalDate = journalDateFor(now);
  const note: ThankYou = {
    id: `${journalDate}:${visitorId}:${thingId}`,
    journalDate,
    visitorId,
    thingId,
    text,
    createdAt: now,
    updatedAt: now,
  };
  return put("thankYous", note);
}

/**
 * The notes that have come, the latest first. One comes some days after the thing went, so it can
 * say what became of it.
 */
export const notesSoFar = (data: Data, today: DateKey): ThankYou[] =>
  list(data, "thankYous")
    .filter((note) => daysBetween(note.journalDate, today) >= NOTE_DAYS)
    .reverse();

/** The woods say that a note has come for this long. After that it is in the notebook. */
const NOTE_NEWS_DAYS = 14;
/** The latest note, while it is still news. */
export function latestNote(data: Data, today: DateKey): ThankYou | null {
  const [note] = notesSoFar(data, today);
  const days = note && daysBetween(note.journalDate, today) - NOTE_DAYS;
  return days !== undefined && days < NOTE_NEWS_DAYS ? note! : null;
}

const swap = (spots: Glade["spots"], from: ThingId | null, to: ThingId | null) =>
  spots.map((s, i) => (i === spots.indexOf(from) ? to : s));

/**
 * Answers an offer once. For "passOn", `note` is the thank-you from content/glade
 * (`thankYouNote(visitorId, thingId)`), saved so the notebook keeps it as it was.
 */
export function respondToOffer(
  data: Data,
  visitId: string,
  answer: OfferAnswer,
  now: Ms,
  note = "",
): Change[] {
  const visit = data.visits[visitId];
  const offer = visit && openOffer(data, visit);
  if (!offer || !offer.answers.includes(answer)) return [];
  const { spots } = gladeOf(data);
  const answered = (offerResult: Visit["offerResult"]) =>
    put("visits", { ...visit, offerResult, seenAt: visit.seenAt ?? now, updatedAt: now });
  if (answer === "decline") return [answered("declined")];
  if (answer === "accept")
    return [
      answered("accepted"),
      patchMain(data, "glade", { spots: swap(spots, null, offer.thingId) }, now),
    ];
  return [
    answered("passedOn"),
    patchMain(data, "glade", { spots: swap(spots, offer.thingId, null) }, now),
    thankYou(visit.visitorId, offer.thingId, note, now),
  ];
}

/** Passes something on, at any time, to a visitor who is here. `note` as in respondToOffer. */
export function passOnThing(
  data: Data,
  thingId: ThingId,
  visitorId: VisitorId,
  now: Ms,
  note: string,
): Change[] {
  const { spots } = gladeOf(data);
  const visit = visitorsHere(data, journalDateFor(now)).find((v) => v.visitorId === visitorId);
  if (!visit || !spots.includes(thingId)) return [];
  // If this visitor was asking for this very thing, that is their answer.
  const asked = openOffer(data, visit);
  if (asked?.kind === "asks" && asked.thingId === thingId)
    return respondToOffer(data, visit.id, "passOn", now, note);
  return [
    patchMain(data, "glade", { spots: swap(spots, thingId, null) }, now),
    thankYou(visitorId, thingId, note, now),
  ];
}

/* ------------------------------------------------ what seeds become: it passes */

/** What can be done now. Whatever there aren't seeds for isn't in it, and nobody says so. */
export interface SeedChoices {
  /** Flowers that can be planted: the kinds that aren't in bloom. */
  flowers: FlowerName[];
  /** Seed for the small birds, who aren't here yet. */
  birds: boolean;
  /** Visitors who can be cooked for: met before, and no meal is out. */
  guests: VisitorName[];
  /** Parts still closed. */
  parts: PartName[];
}
export function seedChoices(data: Data, today: DateKey): SeedChoices {
  const glade = gladeOf(data);
  const seeds = seedBalance(data);
  const bloom = inBloom(glade, today);
  const all = <T>(price: number, names: readonly T[]) => (seeds < price ? [] : [...names]);
  return {
    flowers: all(PRICES.flowers, FLOWERS).filter((f) => !bloom.some((b) => b.kind === f)),
    birds: seeds >= PRICES.birds && birdsHere(glade, today) === null,
    guests: glade.meal
      ? []
      : all(PRICES.meal, VISITOR_NAMES).filter(
          (n) => !NOT_FOR_DINNER.includes(n) && chaptersHeard(data, n) > 0,
        ),
    parts: all(PRICES.part, PARTS).filter((p) => !glade.areas.includes(p)),
  };
}

/** Through which date the small birds come by, or null when they don't. */
const birdsHere = ({ birdsUntil = null }: Glade, today: DateKey) =>
  // Not a date that no scattering today could give: it would come from a clock once set ahead.
  birdsUntil !== null && birdsUntil >= today && daysBetween(today, birdsUntil) <= BIRD_DAYS + 1
    ? birdsUntil
    : null;

/** Plants a patch that blooms for about two weeks and is then over. */
export function plantFlowers(data: Data, kind: FlowerName, now: Ms): Change[] {
  const today = journalDateFor(now);
  const paid = spend(data, "flowers", PRICES.flowers, now);
  if (!paid || !seedChoices(data, today).flowers.includes(kind)) return [];
  const { flowers } = planted(gladeOf(data), kind, today);
  return [paid, patchMain(data, "glade", { flowers }, now)];
}

/** Scatters some for the small birds, who come by for about a week. */
export function feedBirds(data: Data, now: Ms): Change[] {
  const today = journalDateFor(now);
  const paid = spend(data, "birds", PRICES.birds, now);
  if (!paid || !seedChoices(data, today).birds) return [];
  return [paid, patchMain(data, "glade", { birdsUntil: addDays(today, BIRD_DAYS) }, now)];
}

/** Sets out a meal. That visitor is sure to come on the next visit night, and eats it. */
export function setOutMeal(data: Data, visitorId: VisitorName, now: Ms): Change[] {
  const today = journalDateFor(now);
  const paid = spend(data, "meal", PRICES.meal, now);
  if (!paid || !seedChoices(data, today).guests.includes(visitorId)) return [];
  return [paid, patchMain(data, "glade", { meal: { visitorId, setOn: today } }, now)];
}

/** Opens a path to another part of the woods. The one thing seeds become that stays. */
export function openPart(data: Data, part: PartName, now: Ms): Change[] {
  const paid = spend(data, part, PRICES.part, now);
  const { areas } = gladeOf(data);
  if (!paid || areas.includes(part)) return [];
  return [paid, patchMain(data, "glade", { areas: [...areas, part] }, now)];
}

/* ------------------------------------------------------------------ looking */

const storyFirst = (visits: Visit[]) =>
  [...visits].sort((a, b) => Number(a.line !== undefined) - Number(b.line !== undefined));

/**
 * Who is in the glade now, one visit each, the one with a story first. They stay until the next
 * visitors come, however long that takes: nobody leaves because the person was away (I3).
 */
export function visitorsHere(data: Data, today: DateKey): Visit[] {
  // Newest first, so if there are ever too many, whoever a meal was set out for is still here.
  const newest = latestArrivals(data, today).reverse();
  const once = newest.filter((v, i) => i === newest.findIndex((w) => w.visitorId === v.visitorId));
  return storyFirst(once).slice(0, MOST_HERE);
}

export interface GladeView {
  /** What is in each spot. Always the same number of spots. */
  spots: (ThingId | null)[];
  openSpots: number;
  here: Visit[];
  /** The visits in `here` that have not been read. */
  unseen: Visit[];
  spring: "full" | "low";
  flowers: Glade["flowers"];
  /** The small birds are here, through this date. */
  birds: DateKey | null;
  /** Parts that are open besides the glade itself. */
  parts: PartName[];
  /** Who a meal is waiting for. */
  meal: VisitorId | null;
}
export function gladeView(data: Data, today: DateKey): GladeView {
  const glade = gladeOf(data);
  const here = visitorsHere(data, today);
  return {
    spots: glade.spots,
    openSpots: glade.spots.filter((s) => s === null).length,
    here,
    unseen: here.filter((v) => v.seenAt === null),
    spring: glade.springUntil !== null && glade.springUntil >= today ? "full" : "low",
    flowers: inBloom(glade, today),
    birds: birdsHere(glade, today),
    parts: PARTS.filter((p) => glade.areas.includes(p)),
    meal: glade.meal?.visitorId ?? null,
  };
}

export function markVisitSeen(data: Data, ids: readonly string[], now: Ms): Change[] {
  return ids.flatMap((id) => {
    const visit = data.visits[id];
    return visit && visit.seenAt === null
      ? [put("visits", { ...visit, seenAt: now, updatedAt: now })]
      : [];
  });
}

/**
 * The part of their story somebody is at on a visit, for how they look: the one they tell, or for
 * company the last one told. After the end it is one past the last, so 8 for a story of eight.
 */
export function partOf({
  visitorId,
  chapter,
  line,
}: Pick<Visit, "visitorId" | "chapter" | "line">) {
  const over = chapter >= (VISITORS[visitorId as VisitorName]?.chapters ?? 0);
  return line === undefined || over ? chapter : Math.max(0, chapter - 1);
}

export interface StorySoFar {
  visitorId: VisitorName;
  heard: number;
  over: boolean;
  /** How they looked when they last came: see `partOf`. */
  part: number;
}
/** Everyone met so far and how much of their story has been told, for reading it again. */
export function storiesSoFar(data: Data): StorySoFar[] {
  const visits = list(data, "visits").reverse();
  return VISITOR_NAMES.map((visitorId) => {
    const heard = chaptersHeard(data, visitorId);
    const last = visits.find((v) => v.visitorId === visitorId);
    const part = last ? partOf(last) : 0;
    return { visitorId, heard, over: heard >= VISITORS[visitorId].chapters, part };
  }).filter((s) => s.heard > 0);
}
