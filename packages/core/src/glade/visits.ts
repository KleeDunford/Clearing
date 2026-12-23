/**
 * Who comes on a night, and what they bring. All draws are seeded with the glade's own salt and the
 * date, so a retry or a second device gets the same night (see random/).
 *
 * One visitor tells the next part of their story. Any others come for company and say one small
 * line. So open spots make a livelier evening, but nobody who keeps their spots full gets less of a
 * story, there is one new chapter to read a night, and the stories last for months.
 */
import { list } from "../data";
import { draw, pickWeighted } from "../random";
import { daysBetween, journalDateFor } from "../time";
import type { Data, DateKey, Glade, Ms, ThingId, Visit, VisitorId } from "../types";
import {
  COMPANY_PER_OPEN_SPOT,
  MOST_HERE,
  OFFER_CHANCE,
  OFFER_REST_DAYS,
  THING_REST_DAYS,
  THINGS,
  VISITOR_NAMES,
  VISITORS,
  type VisitorName,
} from "./tables";

const isStory = (v: Visit) => v.line === undefined;

/**
 * Chapters the person has heard. A chapter nobody has read yet is told again on the next visit, so
 * someone who stays away from the glade for a month finds one story waiting, not thirty.
 */
export function chaptersHeard(data: Data, visitorId: VisitorId): number {
  return Object.values(data.visits).reduce(
    (n, v) =>
      v.visitorId === visitorId && isStory(v) && v.seenAt !== null ? Math.max(n, v.chapter + 1) : n,
    0,
  );
}

/**
 * Every visit up to `today`, oldest first. Leaves out two kinds: visits from the future, which come
 * from a device whose clock was once set ahead and would otherwise stay the latest forever, and
 * visitors this version of the app has never heard of, from a newer version on another device.
 */
function arrivals(data: Data, today: DateKey): Visit[] {
  return list(data, "visits").filter(
    (v) => v.visitorId in VISITORS && journalDateFor(v.createdAt) <= today,
  );
}

/** Visits that arrived on the latest evening anyone came: usually one night's, sometimes two. */
export function latestArrivals(data: Data, today: DateKey): Visit[] {
  const visits = arrivals(data, today);
  const last = visits[visits.length - 1];
  if (!last) return [];
  const evening = journalDateFor(last.createdAt);
  return visits.filter((v) => journalDateFor(v.createdAt) === evening);
}

/** Things that came up in the last weeks. They rest, so no offer is ever repeated at someone. */
function resting(data: Data, date: DateKey): Set<ThingId> {
  const recent = (d: DateKey) => Math.abs(daysBetween(d, date)) < THING_REST_DAYS;
  return new Set([
    ...seenOffers(data)
      .filter((v) => recent(v.journalDate))
      .map((v) => v.offer!.thingId),
    ...Object.values(data.thankYous)
      .filter((t) => recent(t.journalDate))
      .map((t) => t.thingId),
  ]);
}

/** An offer on a visit nobody saw was never made. */
const seenOffers = (data: Data) =>
  Object.values(data.visits).filter((v) => v.offer && (v.seenAt !== null || v.offerResult));

function drawOffer(data: Data, glade: Glade, date: DateKey): Visit["offer"] {
  const chance = (what: string) => draw(glade.salt, date, what);
  const tooSoon = seenOffers(data).some(
    (v) => Math.abs(daysBetween(v.journalDate, date)) < OFFER_REST_DAYS,
  );
  if (tooSoon || chance("offer") >= OFFER_CHANCE) return null;
  const rest = resting(data, date);
  const mine = THINGS.filter((t) => glade.spots.includes(t));
  // The fuller the glade, the likelier a visitor asks for something instead of offering more.
  const asks = chance("asks") < mine.length / (glade.spots.length + 1);
  const choices = THINGS.filter((t) => !rest.has(t) && mine.includes(t) === asks);
  const thingId = choices[Math.floor(chance("thing") * choices.length)];
  return thingId ? { kind: asks ? "asks" : "gives", thingId } : null;
}

/**
 * New faces come gradually (I7): the more visitors someone has met, the more nights until the next.
 * The second comes after 1 night, the third after 2 more, and all nine take at least 37.
 */
function newFaceDue(history: Visit[], nights: DateKey[]): boolean {
  const firstNight = new Map<VisitorId, DateKey>();
  for (const v of history)
    if (v.journalDate < (firstNight.get(v.visitorId) ?? "9999"))
      firstNight.set(v.visitorId, v.journalDate);
  const latest = [...firstNight.values()].sort().pop();
  return !latest || nights.length - nights.indexOf(latest) >= firstNight.size;
}

/** The visits for one look-back. Always at least one. `glade` is already up to date. */
export function drawVisits(data: Data, glade: Glade, date: DateKey, now: Ms): Visit[] {
  const chance = (what: string) => draw(glade.salt, date, what);
  const heard = Object.fromEntries(VISITOR_NAMES.map((n) => [n, chaptersHeard(data, n)])) as Record<
    VisitorName,
    number
  >;
  const tonight = journalDateFor(now);
  const history = arrivals(data, tonight);
  const nights = [...new Set(history.map((v) => v.journalDate))].sort();
  /** Visit nights since they last came, or last told a chapter: 1 is last time. 99 is never. */
  const since = (n: VisitorName, visits = history): number => {
    const dates = visits.filter((v) => v.visitorId === n).map((v) => nights.indexOf(v.journalDate));
    return dates.length ? nights.length - Math.max(...dates) : 99;
  };
  const chapters = history.filter(isStory);
  const met = new Set(history.map((v) => v.visitorId));

  const hereAlready = history.filter((v) => journalDateFor(v.createdAt) === tonight);
  const available = VISITOR_NAMES.filter((n) => {
    const { needs } = VISITORS[n];
    return !needs.length || needs.some((p: string) => glade.areas.includes(p));
  });
  const free = available.filter((n) => !hereAlready.some((v) => v.visitorId === n));
  /** The longer the wait, the likelier, so no story hangs for long. Nobody comes twice running. */
  const pull = (n: VisitorName, visits: Visit[]) =>
    Math.max(0, since(n, visits) - VISITORS[n].rest) ** 3;
  const unfinished = (n: VisitorName) => heard[n] < VISITORS[n].chapters;

  // Whoever a meal is set out for is sure to come, even if they were here an hour ago.
  const guest = available.find((n) => n === glade.meal?.visitorId);
  const teller =
    guest && unfinished(guest)
      ? guest
      : (newFaceDue(history, nights) && free.find((n) => !met.has(n))) ||
        pickWeighted(
          free.filter((n) => met.has(n) && unfinished(n)),
          (n) => pull(n, chapters),
          glade.salt,
          date,
          "teller",
        );

  const open = glade.spots.filter((s) => s === null).length;
  const more = (what: string) => (chance(what) < open * COMPANY_PER_OPEN_SPOT ? 1 : 0);
  const count = Math.max(
    1,
    Math.min(1 + more("second") + more("third"), MOST_HERE - hereAlready.length),
  );
  // Company is always someone the person has met, so new faces arrive one at a time.
  const company: VisitorName[] = guest && guest !== teller ? [guest] : [];
  while (company.length + (teller ? 1 : 0) < count) {
    const next = pickWeighted(
      free.filter((n) => heard[n] > 0 && n !== teller && !company.includes(n)),
      (n) => pull(n, history),
      glade.salt,
      date,
      `company ${company.length}`,
    );
    if (!next) break;
    company.push(next);
  }

  /** Small lines run in order, and start again with a new set once the story is over. */
  const smallLine = (name: VisitorName) =>
    history.filter(
      (v) =>
        v.visitorId === name &&
        !isStory(v) &&
        v.chapter < VISITORS[name].chapters === unfinished(name),
    ).length;
  const visit = (name: VisitorName, story: boolean): Visit => ({
    id: `${date}:${name}`,
    journalDate: date,
    visitorId: name,
    chapter: heard[name],
    ...(story ? {} : { line: smallLine(name) }),
    offer: null,
    offerResult: null,
    seenAt: null,
    createdAt: now,
    updatedAt: now,
  });
  const visits = [...(teller ? [visit(teller, true)] : []), ...company.map((n) => visit(n, false))];
  // Nobody rested enough: whoever has waited longest comes anyway. A full spring is never ignored.
  if (!visits.length) {
    const pool = free.length ? free : available;
    const name = [...pool].sort((a, b) => since(b) - since(a))[0]!;
    visits.push(visit(name, unfinished(name)));
  }

  // A first meeting is about meeting them, so it never comes with a question.
  const asker = visits[visits.length - 1]!;
  if (heard[asker.visitorId as VisitorName] > 0) asker.offer = drawOffer(data, glade, date);
  return visits;
}
