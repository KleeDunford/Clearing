/**
 * The glade: the reward for looking back on the day. A clearing in a wood where visitors come for
 * the water and stay a little longer when there is room. Hosting, not owning (I5).
 *
 * Every reward is content-blind: it depends on that something was done, never on what (I1, I4).
 * Every rule can be called twice and pays once. Nothing is ever taken away for being away (I3).
 */
import { gladeOf, list, patchMain, profileOf, put } from "../data";
import { hash } from "../random";
import { addDays, journalDateFor } from "../time";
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
  journalDays,
  milestoneOf,
  payJournalDay,
  payStep,
  practiceCount,
  seedBalance,
  spend,
  stepAfter,
  unpaidSteps,
  type MilestoneKind,
} from "./seeds";
import {
  BLOOM_DAYS,
  FLOWERS,
  MAX_PATCHES,
  MOST_HERE,
  NOT_FOR_DINNER,
  PARTS,
  PRICES,
  VISITOR_NAMES,
  VISITORS,
  type FlowerName,
  type PartName,
  type VisitorName,
} from "./tables";
import { chaptersHeard, drawVisits, latestArrivals } from "./visits";

export {
  BLOOM_DAYS,
  FLOWERS,
  MAX_PATCHES,
  PARTS,
  PRICES,
  THINGS,
  VISITOR_NAMES,
  VISITORS,
} from "./tables";
export type { FlowerName, PartName, ThingName, VisitorName } from "./tables";
export { journalDays, practiceCount, seedBalance } from "./seeds";
export type { MilestoneKind } from "./seeds";
export { chaptersHeard } from "./visits";

/* ----------------------------------------------------------------- earning */

const nextClosedPart = (areas: readonly AreaId[]) => PARTS.find((p) => !areas.includes(p));

/**
 * Pays a journal date once, refills the spring, and draws the night's visitors. `writtenAt` is for a
 * look-back that was left unfinished, and saved by itself when its day had closed.
 */
export function rewardReflection(data: Data, date: DateKey, now: Ms, writtenAt = now): Change[] {
  const today = journalDateFor(now);
  const written = journalDateFor(writtenAt);
  if (date !== written && date !== addDays(written, -1)) return [];
  if (data.ledger[`jg:${date}`]) return [];

  const steps = unpaidSteps(data, "journal", journalDays(data) + 1);
  const old = gladeOf(data);
  const areas = [...old.areas];
  for (const step of steps) {
    const part = step.opensPart && nextClosedPart(areas);
    if (part) areas.push(part);
  }
  // Filling in yesterday after today keeps the later date. So does an evening written before a
  // flight west, where the same date comes round again. Nothing later than that is kept: it would
  // come from a clock that was once set ahead.
  const full = addDays(date, 1);
  const kept = old.springUntil !== null && old.springUntil <= addDays(today, 2);
  const glade: Glade = {
    ...old,
    areas,
    springUntil: kept && old.springUntil! > full ? old.springUntil : full,
    // From records that are already saved, so trying again after a failed save gives the same wood.
    salt:
      old.salt ||
      hash(date, profileOf(data).createdAt, data.reflections[date]?.createdAt ?? now).toString(36),
  };
  return [
    ...payJournalDay(data, date, now),
    ...steps.map((s) => payStep("journal", s, now)),
    ...drawVisits(data, glade, date, now).map((v) => put("visits", v)),
    patchMain(data, "glade", { ...glade, meal: null }, now),
  ];
}

/** Pays any practice milestone reached by the finished Pauses and Sort sessions in `data`. */
export function rewardPractice(data: Data, now: Ms): Change[] {
  return unpaidSteps(data, "practice", practiceCount(data)).map((s) => payStep("practice", s, now));
}

/**
 * Opens the next part of the clearing after a room is rated better than its earlier best (I6).
 * A day's last rating is the one that counts, so correcting a slip of the finger opens nothing.
 */
export function rewardRoomBetter(data: Data, now: Ms): Change[] {
  const glade = gladeOf(data);
  const areas = [...glade.areas];
  const rewarded = [...(glade.roomsRewarded ?? [])];
  const byRoom = new Map<string, Map<DateKey, number>>();
  for (const r of list(data, "roomRatings")) {
    const days = byRoom.get(r.roomId) ?? new Map<DateKey, number>();
    byRoom.set(r.roomId, days.set(r.journalDate, r.use));
  }
  for (const [roomId, days] of byRoom) {
    let best: number | null = null;
    for (const [date, use] of [...days].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const key = `${roomId}:${date}`;
      const part = nextClosedPart(areas);
      if (best !== null && use > best && part && !rewarded.includes(key)) {
        areas.push(part);
        rewarded.push(key);
      }
      best = Math.max(best ?? 0, use);
    }
  }
  if (areas.length === glade.areas.length) return [];
  return [patchMain(data, "glade", { areas, roomsRewarded: rewarded }, now)];
}

export interface NextMilestone {
  kind: MilestoneKind;
  /** The count it comes at, and the count now. */
  at: number;
  have: number;
  seeds: number;
  opensPart: boolean;
}
/** There is always a next one, for both kinds. */
export function nextMilestone(data: Data, kind: MilestoneKind): NextMilestone {
  const have = kind === "journal" ? journalDays(data) : practiceCount(data);
  const step = stepAfter(kind, have);
  const opensPart = Boolean(step.opensPart && nextClosedPart(gladeOf(data).areas));
  return { kind, at: step.at, have, seeds: step.seeds, opensPart };
}

export interface RewardSummary {
  seeds: number;
  springFilled: boolean;
  /** Who came, the one with a story first. */
  visitors: VisitorId[];
  milestones: { kind: MilestoneKind; at: number }[];
  parts: AreaId[];
}
/** What a reward changed, for the one line at the end of a flow. Words: content/glade. */
export function rewardSummary(before: Data, after: Data): RewardSummary {
  const earned = list(after, "ledger").filter((e) => !before.ledger[e.id] && e.amount > 0);
  const [was, is] = [gladeOf(before), gladeOf(after)];
  return {
    seeds: earned.reduce((sum, e) => sum + e.amount, 0),
    springFilled: is.springUntil !== was.springUntil,
    visitors: storyFirst(list(after, "visits").filter((v) => !before.visits[v.id])).map(
      (v) => v.visitorId,
    ),
    milestones: earned.flatMap((e) => milestoneOf(e) ?? []),
    parts: is.areas.filter((a) => !was.areas.includes(a)),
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
  return { kind, thingId, answers: [...yes, "decline"], needsSpot };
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

/* ------------------------------------------------ what seeds buy: it passes */

export interface SeedChoices {
  /** Flowers that can be planted: not in bloom now, and a patch is free. */
  flowers: FlowerName[];
  /** Visitors who can be cooked for: met before, and no meal is out. */
  guests: VisitorName[];
  /** Parts still closed. */
  parts: PartName[];
}
/** What there is to choose, whatever the balance. Prices are in PRICES. */
export function seedChoices(data: Data, today: DateKey): SeedChoices {
  const glade = gladeOf(data);
  const bloom = inBloom(glade, today);
  return {
    flowers:
      bloom.length < MAX_PATCHES ? FLOWERS.filter((f) => !bloom.some((b) => b.kind === f)) : [],
    guests: glade.meal
      ? []
      : VISITOR_NAMES.filter((n) => !NOT_FOR_DINNER.includes(n) && chaptersHeard(data, n) > 0),
    parts: PARTS.filter((p) => !glade.areas.includes(p)),
  };
}

/** Planted tomorrow happens too: someone flew west after planting them. */
const inBloom = (glade: Glade, today: DateKey) =>
  glade.flowers.filter((f) => f.plantedOn <= addDays(today, 1) && f.until >= today);

/** Plants a patch that blooms for about two weeks and is then over. */
export function plantFlowers(data: Data, kind: FlowerName, now: Ms): Change[] {
  const today = journalDateFor(now);
  const paid = spend(data, "flowers", PRICES.flowers, now);
  if (!paid || !seedChoices(data, today).flowers.includes(kind)) return [];
  const flowers = [
    ...inBloom(gladeOf(data), today),
    { kind, plantedOn: today, until: addDays(today, BLOOM_DAYS) },
  ];
  return [paid, patchMain(data, "glade", { flowers }, now)];
}

/** Sets out a meal. That visitor is sure to come on the next visit night, and eats it. */
export function setOutMeal(data: Data, visitorId: VisitorName, now: Ms): Change[] {
  const today = journalDateFor(now);
  const paid = spend(data, "meal", PRICES.meal, now);
  if (!paid || !seedChoices(data, today).guests.includes(visitorId)) return [];
  return [paid, patchMain(data, "glade", { meal: { visitorId, setOn: today } }, now)];
}

/** Opens a path to a part of the clearing. The one thing seeds buy that stays. */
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
  /** Parts that are open besides the glade itself. */
  parts: PartName[];
  /** Who a meal is waiting for. */
  meal: VisitorId | null;
  seeds: number;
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
    parts: PARTS.filter((p) => glade.areas.includes(p)),
    meal: glade.meal?.visitorId ?? null,
    seeds: seedBalance(data),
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

/** Everyone met so far and how much of their story has been told, for reading it again. */
export function storiesSoFar(
  data: Data,
): { visitorId: VisitorName; heard: number; over: boolean }[] {
  return VISITOR_NAMES.map((visitorId) => {
    const heard = chaptersHeard(data, visitorId);
    return { visitorId, heard, over: heard >= VISITORS[visitorId].chapters };
  }).filter((s) => s.heard > 0);
}
