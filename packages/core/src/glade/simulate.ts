/**
 * Lives through many evenings as one invented person, using the real rules. Used by the tests, and
 * for tuning the numbers in tables.ts. Not part of the app.
 */
import { applyChanges, emptyData, gladeOf, patchMain, put } from "../data";
import { draw } from "../random";
import { addDays, DAY_MS, HOUR_MS, journalDateFor } from "../time";
import type { Change, Data, DateKey, Ms, PauseRecord, Reflection, SortSession } from "../types";
import {
  feedBirds,
  gladeView,
  markVisitSeen,
  openOffer,
  openPart,
  passOnThing,
  plantFlowers,
  PRICES,
  rewardPractice,
  rewardReflection,
  seedChoices,
  setOutMeal,
  respondToOffer,
  VISITORS,
  type VisitorName,
} from ".";

export interface Person {
  name: string;
  /** Whether they look back on this day (0 is the first). */
  looksBack: (day: number) => boolean;
  /** Reads what the visitors say. */
  reads: boolean;
  /** Does something with their seeds: as soon as there are enough, about once a week, or never. */
  spends: "always" | "weekly" | "never";
  /** Takes every thing offered, says no to all, or passes on all they can. */
  things: "takes" | "declines" | "passesOn";
  /** What they log. The rewards must not be able to tell. */
  logs: "slips" | "wins";
}

export interface Night {
  day: number;
  date: DateKey;
  visitors: string[];
  /** The visitor whose new chapter was told, or null. */
  story: string | null;
  /** They were met for the first time. */
  first: boolean;
  offer: "gives" | "asks" | null;
  openSpots: number;
  balance: number;
  parts: number;
  /** Patches of flowers, the small birds and a meal: what the seeds have become, tonight. */
  lovely: number;
  /** There were seeds for something, and something to do with them. */
  could: boolean;
}

export const FIRST_EVENING: Ms = new Date(2027, 0, 5, 20, 0).getTime();

export function simulate(
  person: Person,
  days: number,
  seed: number,
): { data: Data; nights: Night[] } {
  let data = emptyData();
  const commit = (changes: Change[]) => (data = applyChanges(data, changes));
  const stamped = (id: string, at: Ms) => ({ id, createdAt: at, updatedAt: at });
  commit([patchMain(data, "profile", { why: "Room at the table" }, FIRST_EVENING - seed - 1)]);
  const slip = person.logs === "slips";
  const nights: Night[] = [];
  let shopped = -7;

  for (let day = 0; day < days; day++) {
    if (!person.looksBack(day)) continue;
    const at = FIRST_EVENING + day * DAY_MS;
    const date = journalDateFor(at);

    if (draw(seed, day, "practice") < 0.4) {
      const id = `p${day}`;
      const pause = {
        ...stamped(id, at - HOUR_MS),
        journalDate: date,
        outcome: slip ? "took" : "left",
      } as PauseRecord;
      const sort = {
        ...stamped(id, at - HOUR_MS),
        journalDate: date,
        counts: slip ? { keep: 9, letGo: 0, maybe: 0 } : { keep: 0, letGo: 9, maybe: 0 },
        stoppedEarly: slip,
      } as SortSession;
      commit([draw(seed, day, "kind") < 0.5 ? put("pauses", pause) : put("sorts", sort)]);
      commit(rewardPractice(data, at));
    }

    const reflection = {
      ...stamped(date, at),
      cameIn: slip ? [{ id: "c", what: "A lamp", route: "free", pauseId: null }] : [],
      wentOut: slip ? [] : [{ id: "w", what: "Old papers", way: "recycle", sortId: null }],
      dayRating: slip ? 1 : 5,
    } as unknown as Reflection;
    commit([put("reflections", reflection)]);
    const openSpots = gladeView(data, date).openSpots;
    commit(rewardReflection(data, date, at));

    const { here } = gladeView(data, date);
    const teller = here.find((v) => v.line === undefined);
    const told = teller && teller.chapter < VISITORS[teller.visitorId as VisitorName].chapters;
    const offered = here.map((v) => openOffer(data, v)).find(Boolean);
    const view = gladeView(data, date);
    const choices = seedChoices(data, date);
    nights.push({
      day,
      date,
      visitors: here.map((v) => v.visitorId),
      story: told ? teller.visitorId : null,
      first: teller?.chapter === 0,
      offer: offered?.kind ?? null,
      openSpots,
      balance: view.seeds,
      parts: view.parts.length,
      lovely: view.flowers.length + (view.birds ? 1 : 0),
      could:
        (choices.birds && view.seeds >= PRICES.birds) ||
        (choices.flowers.length > 0 && view.seeds >= PRICES.flowers) ||
        (choices.guests.length > 0 && view.seeds >= PRICES.meal),
    });

    if (person.reads) {
      const later = at + HOUR_MS;
      commit(
        markVisitSeen(
          data,
          here.map((v) => v.id),
          later,
        ),
      );
      for (const visit of here) {
        const offer = openOffer(data, visit);
        if (!offer) continue;
        const yes = offer.answers.find((a) => a !== "decline");
        const says =
          (person.things === "takes" && offer.kind === "gives") ||
          (person.things === "passesOn" && offer.kind === "asks");
        commit(respondToOffer(data, visit.id, says && yes ? yes : "decline", later));
      }
      if (person.things === "passesOn")
        for (const thing of gladeOf(data).spots)
          if (thing && here[0]) commit(passOnThing(data, thing, here[0].visitorId, later, ""));
    }
    if (person.spends === "always" || (person.spends === "weekly" && day - shopped >= 7)) {
      shopped = day;
      const part = seedChoices(data, date).parts[0];
      if (part) commit(openPart(data, part, at));
      // One thing after another, in a different order each time, while the seeds last.
      const wishes = [
        () => {
          const [flower] = seedChoices(data, date).flowers;
          return flower ? plantFlowers(data, flower, at) : [];
        },
        () => feedBirds(data, at),
        () => {
          const { guests } = seedChoices(data, date);
          const guest = guests[day % Math.max(1, guests.length)];
          return guest ? setOutMeal(data, guest, at) : [];
        },
      ];
      wishes.forEach((_, i) => commit(wishes[(day + i) % wishes.length]!()));
    }
  }
  return { data, nights };
}

export const lastDate = (days: number) => addDays(journalDateFor(FIRST_EVENING), days - 1);
