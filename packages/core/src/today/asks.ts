/**
 * The one question about them that Today may hold: a few short ones in the first days, then where a
 * thing ended up, the monthly check, and now and then something to change. Never two at a time, and
 * none for a week once they have put one away (see offered.ts).
 */
import { checkInDueOn, settledButHarder } from "../check-in";
import { applyChanges, patchMain, profileOf, put, settingsOf } from "../data";
import { applyLess, declineLess, needItLess } from "../needless";
import {
  answerRoadmapSuggestion,
  laterQuestions,
  onrampStarted,
  suggestRoadmapChange,
} from "../roadmap";
import { rateRoom, roomToRate, unrateRoom } from "../rooms";
import { restsFromRoom } from "../sort/places";
import { daysBetween, journalDateFor } from "../time";
import type { Change, Data, DateKey, HabitKey, Id, Ms, Room, RoomUse } from "../types";
import type { Asking, Offer } from "./actions";
import { mayComeByMail, nameFor, withoutASpot } from "./half-done";
import { closeOffer, isClosed, questionsRest } from "./offered";

/** How long Today holds out the rest of a welcome they stopped. A guess (P11). */
const SETUP_DAYS = 3;
/** How long after any gentle question on Today before it asks about a room. A guess. */
const ROOM_ASK_DAYS = 7;

/** `browser`: this one can't send a reminder. `dayDone`: the day is written, so nothing about rooms. */
export function askToday(
  data: Data,
  today: DateKey,
  { browser, dayDone }: { browser: boolean; dayDone: boolean },
): Asking | null {
  if (questionsRest(data, today)) return null;
  const days = daysBetween(journalDateFor(profileOf(data).onrampDoneAt ?? 0), today);
  if (onrampStarted(data) && days < SETUP_DAYS)
    return { kind: "questions", route: "/welcome", which: "setup" };
  const which = laterQuestions(data, today);
  if (which) return { kind: "questions", route: `/welcome?ask=${which}`, which };

  const homeless = withoutASpot(data, today);
  if (homeless)
    return {
      kind: "endedUp",
      route: null,
      pauseId: homeless.id,
      item: nameFor(data, homeless.item),
      ...(mayComeByMail(homeless) ? { byMail: true } : null),
    };
  const check = checkInDueOn(data);
  if (check && check <= today) return { kind: "checkIn", route: "/check-in" };
  // Nothing more on the first day: they have been asked enough.
  const offer = days > 0 ? offerToday(data, today, browser, dayDone) : null;
  return offer && { kind: "offer", route: null, offer };
}

/** One a day at most, whatever they said to it. */
function offerToday(data: Data, today: DateKey, browser: boolean, dayDone: boolean): Offer | null {
  if (settingsOf(data).askedOn === today) return null;
  if (!browser && reminderToOffer(data)) return { kind: "reminder" };
  const habit = habitToTakeUp(data, today);
  if (habit) return { kind: "again", habit };
  const change = suggestRoadmapChange(data, today);
  if (change) return { kind: "suggestion", change };
  if (profileOf(data).roadmapAskedOn === today) return null;
  const less = needItLess(data, today);
  if (less) return { kind: "less", less };
  // Its name is the question, and names can stay off this screen.
  const room = dayDone || settingsOf(data).discreet ? null : roomToAskAbout(data, today);
  return room && { kind: "room", id: room.id, name: room.name };
}

/**
 * The room to ask about: the one the Rooms page is asking about, and only when nothing else was
 * asked in the last week. So it never comes with another question, and "not now" holds until next
 * week. A room where sorting was too much is left alone for a day.
 */
export function roomToAskAbout(data: Data, today: DateKey): Room | null {
  const { askedOn } = settingsOf(data);
  if (askedOn && daysBetween(askedOn, today) < ROOM_ASK_DAYS) return null;
  const room = roomToRate(data, today);
  return room && restsFromRoom(data, room.id, today) ? null : room;
}

/** The evening reminder is offered once, after a first look-back. It is always in Settings. */
export function reminderToOffer(data: Data): boolean {
  const { reminder, reminderOffered } = settingsOf(data);
  return !reminder.on && !reminderOffered && Object.keys(data.reflections).length > 0;
}

const againKey = (habit: HabitKey) => `again:${habit}`;
/**
 * A habit they called settled, when their monthly check says that it got harder since. Offered
 * once, here and on the roadmap, and whatever they say it isn't asked again for a long while.
 */
export function habitToTakeUp(data: Data, today: DateKey): HabitKey | null {
  const habit = settledButHarder(data);
  return habit && !isClosed(data, againKey(habit), today) ? habit : null;
}

/**
 * What they say to one of them. A yes to a reminder only opens its page. How a room is working is
 * answered with `rateOnToday`, and until then the question stays, unless they say "not now".
 */
export const answerOffer = (data: Data, offer: Offer, yes: boolean, now: Ms): Change[] =>
  withAskedOn(data, whatItChanges(data, offer, yes, now), now);

/** One tap: how a room is working now. Nothing else is asked that day. */
export const rateOnToday = (data: Data, roomId: Id, use: RoomUse, now: Ms): Change[] =>
  withAskedOn(data, rateRoom(data, roomId, use, "", now), now);
/** Takes that back. `before` is everything as it was when they answered. */
export const unrateOnToday = (data: Data, roomId: Id, before: Data, now: Ms): Change[] => [
  ...unrateRoom(data, roomId, now, before.roomRatings[`${roomId}:${journalDateFor(now)}`]),
  patchMain(data, "settings", { askedOn: settingsOf(before).askedOn }, now),
];
function whatItChanges(data: Data, offer: Offer, yes: boolean, now: Ms): Change[] {
  switch (offer.kind) {
    case "reminder":
      return [patchMain(data, "settings", { reminderOffered: journalDateFor(now) }, now)];
    case "suggestion":
      return answerRoadmapSuggestion(data, offer.change, yes, now);
    case "again": {
      const { habit } = offer;
      const closed = closeOffer(data, againKey(habit), now);
      return yes
        ? [...closed, ...answerRoadmapSuggestion(data, { habit, reason: "cameIn" }, true, now)]
        : closed;
    }
    case "less":
      return (yes ? applyLess : declineLess)(data, offer.less, now);
    case "room":
      return [];
  }
}

/** Takes that back. `before` is everything as it was when they answered. */
export const undoOffer = (before: Data, now: Ms): Change[] => [
  put("settings", { ...settingsOf(before), updatedAt: now }),
  put("profile", { ...profileOf(before), updatedAt: now }),
];

/** What an answer to a gentle question changes, and the day of it, so nothing else is asked today. */
export function withAskedOn(data: Data, changes: readonly Change[], now: Ms): Change[] {
  const after = applyChanges(data, changes);
  return [...changes, patchMain(after, "settings", { askedOn: journalDateFor(now) }, now)];
}
