/**
 * What is on its way out, wherever it comes up: Today, What’s waiting, the look-back, and the page of
 * a Maybe box. The rules are in core/sort/leaving.
 */
import { formatDate, lastDayBack } from "@clearing/core";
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

export const leavingWords = {
  /** In a list, where the day and the way are under it: their own words as they are. */
  listed: ({ from, what, name }: Leaves) => {
    if (what.trim()) return what.trim();
    if (from === "maybeBox") return name.trim() || "Maybe box";
    return capital(leavingName({ from, what, name }).name);
  },
  /** "To donate, tomorrow". Once its day has gone by, the question. */
  line: (plan: Pick<LeavingPlan, "way" | "when">, today: DateKey, many = false) =>
    plan.when < today ? (many ? "Are they gone?" : "Is it gone?") : capital(leavesHow(plan, today)),

  /** On its day, from the morning (`goingOutToday`). The last day to return something is here too. */
  goingOut: (it: Leaves & { plan: LeavingPlan }, today: DateKey) => {
    const { name, many } = leavingName(it);
    const last = lastDayBack(it.plan, today);
    const until = last && `${last === today ? "Today" : "Tomorrow"} is the last day`;
    if (it.plan.when !== today && until)
      return {
        title: `${until} to return ${name}`,
        detail: many
          ? "Send them back, or take them to the store."
          : "Send it back, or take it to the store.",
      };
    return {
      title: `Going out today: ${name}`,
      detail: [how(it.plan, it), until && `${until}.`].filter(Boolean).join(" "),
    };
  },
  /** In the evening of its day, and after that (`leavingToAsk`). */
  ask: (it: Leaves & { plan: Pick<LeavingPlan, "way"> }) => {
    const { name, many } = leavingName(it);
    return { title: `${many ? "Are" : "Is"} ${name} gone?`, detail: how(it.plan, it) };
  },
  answers: (many: boolean) => ({
    gone: many ? "They’re gone" : "It’s gone",
    notToday: "Not today",
    another: "Pick another day",
    keep: many ? "I’ll keep them" : "I’ll keep it",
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
    own: "Pick a day",
    save: "Save",
  },
  /** Said once, in place of the question. */
  said: {
    gone: (day: DateKey, today: DateKey) =>
      day === today ? "Written down." : `Written down for ${formatDate(day)}.`,
    notToday: "That’s fine. It will be here tomorrow.",
    moved: (day: DateKey, today: DateKey) => `Moved to ${dayName(day, today)}.`,
    keep: (many: boolean) => (many ? "They stay." : "It stays."),
  },
};
const dayName = (day: DateKey, today: DateKey) => onDay(day, today).replace(/^on /, "");
