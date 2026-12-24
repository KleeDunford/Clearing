/** What they said they would come back to, and whose day is here. Nothing here is ever let drop. */
import { settingsOf } from "../data";
import { comesUpOn, dueMaybeBoxes } from "../maybe";
import { mayBeGone, saidThen, waitingList } from "../pause/waiting";
import { goingOutToday, lastDayBack, leavingToAsk } from "../sort/leaving";
import type { Leaving } from "../sort/leaving";
import { daysBetween, journalDateFor } from "../time";
import type { Data, DateKey, Ms, PauseRecord } from "../types";
import type { Promised } from "./actions";
import { nameFor } from "./half-done";

/** It leads Today on its day and the next. After that it is a row, for as long as it takes. A guess. */
const LEADS_FOR = 1;

export interface Due {
  /** The day it came up. */
  since: DateKey;
  /** New enough to lead. */
  fresh: boolean;
  /** It can go back to the store until today or tomorrow, and not after that. */
  last: boolean;
  action: Promised;
}

/**
 * What they planned for today, and everything that waits for an answer: first what can go back for
 * the last time today or tomorrow, and then the latest.
 */
export function promisesDue(data: Data, now: Ms): Due[] {
  const today = journalDateFor(now);
  const due: Omit<Due, "fresh" | "last">[] = [
    ...goingOutToday(data, now).map((it) => ({
      since: today,
      action: { kind: "goingOut" as const, route: null, it: quietly(data, it) },
    })),
    ...leavingToAsk(data, now).map(({ from, id, what, name, plan, since }) => ({
      since,
      action: {
        kind: "letGo" as const,
        route: null,
        from,
        id,
        way: plan.way,
        ...(plan.backBy ? { plan } : null),
        what: nameFor(data, what),
        item: nameFor(data, name),
      },
    })),
    ...waitingList(data, now).flatMap(({ pause, due }) =>
      due ? [{ since: pause.waitUntil ?? today, action: theThing(data, pause) }] : [],
    ),
    ...dueMaybeBoxes(data, today).map((box) => ({
      since: comesUpOn(box),
      action: {
        kind: "maybe" as const,
        route: `/maybe/${box.id}`,
        id: box.id,
        item: nameFor(data, box.label),
      },
    })),
  ];
  return due
    .map((d) => ({
      ...d,
      fresh: daysBetween(d.since, today) <= LEADS_FOR,
      last: soonGone(d, today) < LATER,
    }))
    .sort((a, b) => soonGone(a, today) - soonGone(b, today) || daysBetween(a.since, b.since));
}

/** What can go back to the store for the last time comes before the rest: the others can wait. */
function soonGone({ action }: Pick<Due, "action">, today: DateKey): number {
  const plan =
    action.kind === "goingOut" ? action.it.plan : action.kind === "letGo" ? action.plan : null;
  const last = plan && lastDayBack(plan, today);
  return last ? daysBetween(today, last) : LATER;
}
const LATER = 2;

/** Without its names, when they stay off this screen. */
function quietly(data: Data, { makesRoomFor, ...it }: Leaving): Leaving {
  const forIt = nameFor(data, makesRoomFor ?? "");
  return {
    ...it,
    what: nameFor(data, it.what) ?? "",
    name: nameFor(data, it.name) ?? "",
    ...(forIt ? { makesRoomFor: forIt } : null),
  };
}

/** The thing they waited on, by name, or by where it was. Names stay off a shared screen. */
function theThing(data: Data, pause: PauseRecord): Promised {
  const item = nameFor(data, pause.item);
  const place = pause.placeSkipped ? null : pause.place;
  const { discreet } = settingsOf(data);
  const { reasons, words: note } = saidThen(pause);
  return {
    kind: "waiting",
    route: null,
    id: pause.id,
    item,
    ...(place && !item && !discreet ? { place } : null),
    ...(!item && !discreet ? { seenOn: pause.journalDate } : null),
    ...(pause.price && !discreet ? { price: pause.price } : null),
    ...(place === "online" ? { online: true } : null),
    ...(note && !discreet ? { note } : null),
    ...(reasons.includes("cantPay") && !discreet ? { cantPay: true } : null),
    ...(reasons.includes("noSpot") ? { noSpot: true } : null),
    ...(mayBeGone(place) ? { mayBeGone: true } : null),
  };
}
