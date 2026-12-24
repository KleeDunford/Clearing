/**
 * What is on its way out, wherever it comes up: Today, What’s waiting, the look-back, and the page of
 * a Maybe box. The rules are in core/sort/leaving.
 */
import { addDays, daysBetween, formatDate, isAfterLastDay, lastDayGone } from "@clearing/core";
import type { DateKey, Leaving, LeavingPlan, WayOut } from "@clearing/core";
import { onDay } from "../pause";
import { fromWhere, saysWhere, theThing } from "./naming";
import type { Named } from "./naming";

/** After what it is: "The let-go pile: to donate". */
export const wayPhrase: Record<WayOut, string> = {
  donate: "to donate",
  giveTo: "to give to someone",
  putOut: "to give away for free",
  recycle: "to recycle",
  bin: "for the trash",
  sell: "to sell",
  return: "back to the store",
};
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "to donate, tomorrow": how something leaves, and when. */
export const leavesHow = ({ way, when }: Pick<LeavingPlan, "way" | "when">, today: DateKey) =>
  way ? `${wayPhrase[way]}, ${onDay(when, today)}` : onDay(when, today);

/**
 * What it takes to name something that leaves. Where names stay hidden, give blanks: it is then "the
 * let-go pile" or "your Maybe box".
 */
export type Leaves = Pick<Leaving, "from" | "what" | "name" | "makesRoomFor">;

export function leavingName({ from, what, name }: Leaves): Named {
  if (what.trim()) return theThing(what);
  const place = name.trim();
  if (from === "maybeBox")
    return {
      name: !place
        ? "your Maybe box"
        : saysWhere(place)
          ? `your Maybe box ${fromWhere(place)}`
          : `your Maybe box “${place}”`,
      many: false,
    };
  if (from === "pause") return { name: "it", many: false };
  if (!place) return { name: "the let-go pile", many: false };
  const spot = saysWhere(place) ? fromWhere(place) : `from ${theThing(place).name}`;
  return { name: `the things ${spot}`, many: true };
}

/** The way it goes, as a line of its own. */
function how({ way }: Pick<LeavingPlan, "way">, { makesRoomFor = "" }: Partial<Leaves>): string {
  if (way) return `${capital(wayPhrase[way])}.`;
  return makesRoomFor.trim()
    ? `It makes room for ${theThing(makesRoomFor).name}.`
    : "It makes room for something you took home.";
}

/* ------------------------------------------------ the last day it can go back to the store */

/** What it takes to say that. The rest of the plan is there where it has one. */
type GoesBack = Pick<LeavingPlan, "way" | "backBy"> & Partial<LeavingPlan>;
const lastDayOf = ({ way, backBy, done }: GoesBack) =>
  way === "return" && backBy && !done ? backBy : null;

/** One plain sentence with that day in it, true on every day. Empty where there is no such day. */
export function lastDayLine(plan: GoesBack, today: DateKey, many: boolean): string {
  const day = lastDayOf(plan);
  if (!day) return "";
  const days = daysBetween(today, day);
  if (days > 1) return `${many ? "They" : "It"} can go back until ${formatDate(day)}.`;
  if (days === 1) return "Tomorrow is the last day.";
  if (days === 0) return "Today is the last day.";
  return `The last day was ${dayBefore(day, today)}.`;
}
/** "yesterday", "Thursday", and after a week "Thursday, January 14". */
function dayBefore(day: DateKey, today: DateKey): string {
  const days = daysBetween(day, today);
  if (days === 1) return "yesterday";
  return days < 7 ? formatDate(day, { weekday: "long" }) : formatDate(day);
}
/** The last day has gone by and they haven't answered since. */
const isLate = (plan: GoesBack, today: DateKey) => !plan.lateSaid && !!lastDayGone(plan, today);
/** Whether a card says it also where it has no room for all of its words. One far off can wait. */
function isNear(plan: GoesBack, today: DateKey): boolean {
  const day = lastDayOf(plan);
  return !!day && !plan.lateSaid && day <= addDays(today, 1);
}
/** What can be done then. Said with it once. */
const lateHelp = (many: boolean) =>
  many
    ? "Some stores still take them, or they can go another way."
    : "Some stores still take it, or it can go another way.";
/** What Today says about it. `stays` is what a card says that has no room for `detail`. */
interface CardWords {
  title: string;
  detail: string;
  stays: string;
}
const sentences = (...lines: (string | false)[]) => lines.filter(Boolean).join(" ");

export const leavingWords = {
  /** In a list, where the day and the way are under it: their own words as they are. */
  listed: ({ from, what, name }: Leaves) => {
    if (what.trim()) return what.trim();
    if (from === "maybeBox") return name.trim() || "Maybe box";
    return capital(leavingName({ from, what, name }).name);
  },
  /**
   * "To donate, tomorrow". Once its day has gone by, the question. The last day it can go back is
   * here as well, whichever day it is.
   */
  line: (
    plan: Pick<LeavingPlan, "way" | "when" | "backBy"> & Partial<LeavingPlan>,
    today: DateKey,
    many = false,
  ) => {
    const asks = plan.when < today;
    const line = asks ? (many ? "Are they gone?" : "Is it gone?") : capital(leavesHow(plan, today));
    if (!asks && lastDayOf(plan) === plan.when) return `${line}, the last day`;
    const last = lastDayLine(plan, today, many);
    return last ? `${line}${asks ? "" : "."} ${last}` : line;
  },
  /** Under that line, on What's waiting, until they have answered: the store isn't the only way. */
  late: (plan: LeavingPlan, today: DateKey, many: boolean) =>
    isLate(plan, today) ? lateHelp(many) : "",

  /** Over the days to pick another one from: "Back to the store. Today is the last day." */
  goesBack: (plan: LeavingPlan, today: DateKey, many: boolean) => {
    const last = lastDayLine(plan, today, many);
    return last && sentences(how(plan, {}), last);
  },

  /** On its day, from the morning (`goingOutToday`). The last day to return something is here too. */
  goingOut: (it: Leaves & { plan: LeavingPlan }, today: DateKey): CardWords => {
    const { name, many } = leavingName(it);
    const { plan } = it;
    const day = lastDayOf(plan);
    if (day && isLate(plan, today))
      return {
        title: `The last day to return ${name} was ${dayBefore(day, today)}`,
        detail: lateHelp(many),
        stays: lateHelp(many),
      };
    if (day && plan.when !== today && day <= addDays(today, 1))
      return {
        title: `${day === today ? "Today" : "Tomorrow"} is the last day to return ${name}`,
        detail: many
          ? "Send them back, or take them to the store."
          : "Send it back, or take it to the store.",
        stays: "",
      };
    const detail = sentences(how(plan, it), !plan.lateSaid && lastDayLine(plan, today, many));
    return {
      title: `Going out today: ${name}`,
      detail,
      stays: isNear(plan, today) ? detail : "",
    };
  },
  /** In the evening of its day, and after that (`leavingToAsk`). */
  ask: (
    it: Leaves & { plan: Pick<LeavingPlan, "way" | "backBy"> & Partial<LeavingPlan> },
    today: DateKey,
  ): CardWords => {
    const { name, many } = leavingName(it);
    const { plan } = it;
    const last = !plan.lateSaid && lastDayLine(plan, today, many);
    const detail = isLate(plan, today)
      ? sentences(last, lateHelp(many))
      : sentences(how(plan, it), last);
    return {
      title: `${many ? "Are" : "Is"} ${name} gone?`,
      detail,
      stays: isNear(plan, today) ? detail : "",
    };
  },
  answers: (many: boolean) => ({
    gone: many ? "They’re gone" : "It’s gone",
    notToday: "Not today",
    another: "Pick another day",
    keep: many ? "I’ll keep them" : "I’ll keep it",
    /** Where the last day to return it has passed, and where they look at it by themselves. */
    otherWay: "Another way",
  }),
  /** After "They’re gone", when it can have been another day than today (`asksWhichDay`). */
  whichDay: {
    title: "Which day?",
    today: "Today",
    yesterday: "Yesterday",
    other: "Another day",
    save: "Save",
  },
  anotherDay: {
    title: "Pick another day",
    tomorrow: "Tomorrow",
    week: "In a week",
    /** In place of "In a week", when it can't go back any more by then. */
    lastDay: (day: DateKey) =>
      `The last day, ${formatDate(day, { month: "long", day: "numeric" })}`,
    own: "Pick a day",
    save: "Save",
  },
  /** How it leaves, put right after the plan was made. */
  otherWay: {
    title: "Another way",
    /** Last in the list, after "Donate it" and the others. */
    keep: "Keep it",
    save: "Save",
    /** On a press of "Save" before there is a choice. */
    missing: "Pick a way first.",
  },
  /** The last day it can go back, added or put right after the plan was made. */
  lastDay: {
    add: "Add the last day it can go back",
    change: "Change the last day",
    title: "The last day it can go back",
    save: "Save",
    remove: "Remove the day",
    missing: "Pick a day first.",
  },
  /** For a day they pick themselves that is later than the last one. */
  afterLastDay: (many: boolean) => `That’s after the last day ${many ? "they" : "it"} can go back.`,

  /**
   * Said once, in place of the question. On Today the thing is named, because its row is gone then.
   * `it` is left out where the name still stands over the line.
   */
  said: {
    gone: (day: DateKey, today: DateKey, it?: Leaves) => {
      const on = day === today ? "" : ` for ${formatDate(day)}`;
      const name = it && titled(it);
      return name ? `${name}: written down${on}.` : `Written down${on}.`;
    },
    /** `plan` is what it was before this answer. */
    notToday: (it: Leaves & { plan: LeavingPlan }, today: DateKey, named: boolean) => {
      const { name, many } = leavingName(it);
      const [thing, they] = many ? [name, "they"] : [name, "it"];
      const here = `That’s fine. ${named ? capital(thing) : capital(they)} will be here tomorrow`;
      const day = lastDayOf(it.plan);
      const last = `Today is the last day ${they} can go back.`;
      // With a later day of its own it isn't on Today tomorrow.
      if (day === today && it.plan.when > addDays(today, 1)) return `That’s fine. ${last}`;
      if (day === today) return `${here}. ${last}`;
      if (day === addDays(today, 1)) return `${here}, the last day ${they} can go back.`;
      return `${here}.`;
    },
    /** `plan` is what it was before this answer. */
    moved: (day: DateKey, today: DateKey, it: Leaves & { plan: LeavingPlan }, named: boolean) => {
      const name = named && titled(it);
      const { many } = leavingName(it);
      const last =
        lastDayOf(it.plan) === day ? `, the last day ${many ? "they" : "it"} can go back` : "";
      const after = isAfterLastDay(it.plan, day) && !lastDayGone(it.plan, today);
      return sentences(
        `${name ? `${name}:` : "Moved to"} ${dayName(day, today)}${last}.`,
        after && leavingWords.afterLastDay(many),
      );
    },
    keep: (it: Leaves, named: boolean) => {
      const { name, many } = leavingName(it);
      const thing = named ? capital(name) : many ? "They" : "It";
      return `${thing} ${many ? "stay" : "stays"}.`;
    },
    /** "The green boots: to donate, tomorrow." `plan` is the new one. */
    otherWay: (plan: LeavingPlan, today: DateKey, it: Leaves, named: boolean) => {
      const name = named && titled(it);
      const line = `${leavesHow(plan, today)}.`;
      return name ? `${name}: ${line}` : capital(line);
    },
  },
};
/** At the start of a line of its own. Empty for a thing nobody named: "It: tomorrow" is no line. */
function titled(it: Leaves): string {
  const { name } = leavingName(it);
  return name === "it" ? "" : capital(name);
}
const dayName = (day: DateKey, today: DateKey) => onDay(day, today).replace(/^on /, "");
