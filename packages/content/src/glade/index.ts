/**
 * The words of the glade: its visitors and their stories, the things that pass through it, and
 * everything the Clearing screen says.
 *
 * Rules for these words: the stories may rhyme with what the app is about, but nobody in them gives
 * advice. A visitor is never compared with the person. No visitor ever left because the person was
 * away. "No, thank you" is met as warmly as "yes, please". What seeds buy is said to be temporary.
 */
import type {
  FlowerName,
  GladeView,
  MilestoneKind,
  NextMilestone,
  PartName,
  RewardSummary,
  ThingName,
  VisitorName,
} from "@clearing/core/glade";
import type { Visit } from "@clearing/core";
import { FLOWER_WORDS, PART_WORDS, THING_WORDS } from "./places";
import type { VisitorWords } from "./types";
import { deer } from "./visitors/deer";
import { fox } from "./visitors/fox";
import { hedgehog } from "./visitors/hedgehog";
import { heron } from "./visitors/heron";
import { otter } from "./visitors/otter";
import { owl } from "./visitors/owl";
import { rabbit } from "./visitors/rabbit";
import { robin } from "./visitors/robin";
import { traveler } from "./visitors/traveler";

export type { VisitorWords } from "./types";
export { FLOWER_WORDS, PART_WORDS, THING_WORDS };

export const VISITOR_WORDS: Record<VisitorName, VisitorWords> = {
  robin,
  hedgehog,
  rabbit,
  heron,
  fox,
  owl,
  deer,
  otter,
  traveler,
};

/* The database keeps ids as plain strings; these look them up. */
export const visitorWords = (id: string) => VISITOR_WORDS[id as VisitorName];
export const thingWords = (id: string) => THING_WORDS[id as ThingName];
export const partWords = (id: string) => PART_WORDS[id as PartName];
export const flowerWords = (id: string) => FLOWER_WORDS[id as FlowerName];

/** "the robin", for the middle of a sentence. */
export const theVisitor = (id: string) => {
  const { name } = visitorWords(id);
  return name.charAt(0).toLowerCase() + name.slice(1);
};

const listed = (names: string[]) =>
  names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const seedCount = (n: number) => count(n, "seed", "seeds");

/* ------------------------------------------------------------ what they say */

/** What a visitor says on this visit: the next part of their story, or a small line. */
export function visitText(visit: Pick<Visit, "visitorId" | "chapter" | "line">): string {
  const { story, company, after } = visitorWords(visit.visitorId);
  if (visit.line === undefined) return story[visit.chapter] ?? after[0]!;
  const lines = visit.chapter < story.length ? company : [...after, ...company];
  return lines[visit.line % lines.length]!;
}

/** What they say when they have a question. `kind` and `thingId` come from core's `openOffer`. */
export function offerText(visitorId: string, kind: "gives" | "asks", thingId: string): string {
  const words = visitorWords(visitorId);
  const { a, the } = thingWords(thingId);
  return kind === "gives" ? words.offers(a) : words.asks(the);
}

/** What they say once it is answered. "passOn" is also for a thing they were given unasked. */
export function answerText(
  visitorId: string,
  kind: "gives" | "asks",
  answer: "accept" | "decline" | "passOn",
): string {
  const words = visitorWords(visitorId);
  if (answer === "passOn") return words.given;
  if (answer === "accept") return words.accepted;
  return kind === "gives" ? words.declined : words.kept;
}

/** Give this to core's `respondToOffer` and `passOnThing`, so the notebook keeps the note. */
export const thankYouNote = (visitorId: string, thingId: string): string =>
  visitorWords(visitorId).thanks[thingId as ThingName];

/* ---------------------------------------------------- what a reward brought */

const reached = (kind: MilestoneKind, at: number) =>
  kind === "journal"
    ? `You've looked back on ${count(at, "evening", "evenings")}.`
    : at === 1
      ? "That's your first practice."
      : `You've practiced ${at} times.`;

/**
 * What one evening, one practice or one better room brought, in a line or two. Empty when nothing
 * did. It is read outside the clearing, so it says where this is happening.
 */
export function rewardLine(summary: RewardSummary): string {
  const { seeds, springFilled, visitors, milestones, parts } = summary;
  const parties = listed(visitors.map(theVisitor));
  const came = parties && `${parties} ${visitors.length === 1 ? "has" : "have"} come to drink`;
  const water = [springFilled && "the spring is full", came].filter(Boolean).join(", and ");
  const path =
    parts.length && `there's a path to ${listed(parts.map((p) => partWords(p).the))} now`;
  const [first, second] = [water, path].filter(Boolean) as string[];
  return [
    first && `In the clearing, ${first}.`,
    second && `${sentence(second)}.`,
    ...milestones.map((m) => reached(m.kind, m.at)),
    seeds &&
      `You have ${count(seeds, "more seed", "more seeds")}${first ? "" : " for the clearing"}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

/** The next milestone, as a fact and not a target. "In all", because days off cost nothing. */
export function milestoneLine(next: NextMilestone): string {
  const brings = `${seedCount(next.seeds)}${next.opensPart ? " and a new path" : ""}`;
  if (next.at === 1) return `At your first practice: ${brings}.`;
  const [what, soFar] =
    next.kind === "journal" ? ["evenings", "looked back on"] : ["practices", "done"];
  const have = next.have ? ` You've ${soFar} ${next.have} so far.` : "";
  return `At ${next.at} ${what} in all: ${brings}.${have}`;
}

/* -------------------------------------------------------------- the screen */

export const glade = {
  title: "The clearing",
  intro: "A glade in a wood. Look back on your day, and the spring fills. Then somebody comes by.",

  spring: {
    full: "The spring is full. You can hear it from the path.",
    low: "The spring is low and quiet. It fills again when you look back on a day.",
  },
  nobodyYet:
    "Nobody has been by yet. When you look back on a day, the spring fills, and somebody comes to drink.",
  /** In the evening, when the spring is low. */
  lookBack: "Look back on today",

  visitors: {
    title: "Who's here",
    listen: (id: string) => `Listen to ${theVisitor(id)}`,
    /** Shown beside a visitor the person has not listened to yet. */
    unread: "Has something to say",
    /** They have been listened to, and what they asked is still open. */
    asking: "Has a question for you",
    next: "Next",
    done: "Done",
    reading: "Some visitors have the next part of a story. Others come for the company.",
  },
  stories: {
    title: "Stories so far",
    line: "Every part you've heard is here to read again.",
    empty: "When you've heard part of a story, you can read it again here.",
    part: (n: number) => `Part ${n}`,
    /** The caption under a visitor's picture, as in a field guide: "Hedgehog". */
    caption: (id: string) => sentence(visitorWords(id).name.replace(/^The /, "")),
    /** Under the caption: how much of the story has been told. */
    far: (heard: number, over: boolean) =>
      over ? "Whole story" : count(heard, "part so far", "parts so far"),
    going: "There's more to come.",
    over: "That's the whole story. They still come by.",
  },

  spots: {
    title: "In the glade",
    open: "An open spot",
    openLine: "Room for somebody to sit.",
    count: (open: number) =>
      open === 0
        ? "Every spot has something in it."
        : `${count(open, "open spot", "open spots")}. The more room there is, the more visitors sit down.`,
    fixed: "There are five spots, and there will always be five.",
  },
  offers: {
    accept: "Yes, please",
    decline: "No, thank you",
    passOn: "Yes, it's yours",
    keep: "I'd like to keep it",
    needsSpot:
      "Every spot has something in it. You can pass something on first, or say no, thank you. Both are good answers.",
    /** A plain word after each answer, under what the visitor says. */
    accepted: (thingId: string) => `${sentence(thingWords(thingId).the)} is in the glade now.`,
    declined: "You decided. The glade stays as it is.",
    passedOn: (thingId: string) =>
      `You passed on ${thingWords(thingId).the}. There's a thank-you note in your notebook.`,
    kept: (thingId: string) => `You decided. ${sentence(thingWords(thingId).the)} stays.`,
  },
  passOn: {
    start: "Pass something on",
    which: "What would you like to pass on?",
    title: (thingId: string) => `Pass on ${thingWords(thingId).the}`,
    line: "It goes to somebody who's here now, and they'll write you a note. It's theirs after that.",
    to: (visitorId: string) => `Give it to ${theVisitor(visitorId)}`,
    nobody: "There's nobody here to give it to yet. It can wait.",
    cancel: "Leave it where it is",
  },
  thankYous: {
    title: "Thank-you notes",
    from: (visitorId: string, thingId: string) =>
      `From ${theVisitor(visitorId)}, for ${thingWords(thingId).the}`,
    empty: "When you pass something on, the thank-you note is kept here.",
  },

  seeds: {
    title: "Seeds",
    have: (n: number) => (n ? `You have ${seedCount(n)}.` : "No seeds at the moment."),
    open: "What seeds are for",
    from: "Seeds come from looking back on your day, and from practice: pausing before something comes in, or sorting a small area. A hard day earns the same as an easy one. What you kept or brought home makes no difference.",
    /** Above the two lines from `milestoneLine`. */
    next: "Coming up",
    lasting:
      "Seeds buy things for a while: flowers that bloom and finish, and a meal that gets eaten. A path is the one thing that stays.",
    price: seedCount,
    short: (price: number) => `This takes ${seedCount(price)}. There's no rush, it'll be here.`,
  },
  flowers: {
    title: "Plant some flowers",
    line: "They bloom for about two weeks, and then they're over. They don't do anything. They're flowers.",
    button: (id: string) => `Plant ${flowerWords(id).name.toLowerCase()}`,
    done: (id: string) =>
      id === "heather"
        ? "The heather is in. It'll be here for about two weeks."
        : `The ${flowerWords(id).name.toLowerCase()} are in. They'll be here for about two weeks.`,
    until: (id: string, date: string) => `${flowerWords(id).name}, in bloom until about ${date}.`,
    none: "Nothing's planted at the moment. The grass is doing well.",
    full: "Three patches are in bloom, and that's all there's room for. When one finishes, you can plant another.",
  },
  meal: {
    title: "Set out a meal",
    line: "Choose a visitor. They'll come the next time the spring fills, eat it, and say what they have to say.",
    button: (id: string) => `Set out a meal for ${theVisitor(id)}`,
    done: (id: string) =>
      `There's a meal out for ${theVisitor(id)}, who'll come the next time the spring fills.`,
    nobody: "Once you've heard from a visitor, you can set out a meal for them.",
  },
  paths: {
    title: "Open a path",
    line: "A path leads to another part of the clearing, and it stays open for good. Paths also open by themselves, after some evenings, and when a room at home gets easier to use.",
    button: (id: string) => `Open the path to ${partWords(id).the}`,
    done: (id: string) => `There's a path to ${partWords(id).the} now. It stays open.`,
    all: "Every path is open.",
  },
};

/**
 * The whole picture in words, for someone who listens to the screen. Leaves out a thing or a flower
 * that came from a newer version of the app and has no words here.
 */
export function describeGlade(view: GladeView): string {
  const things = view.spots.flatMap((s) => (s && thingWords(s)?.a) || []);
  const flowers = view.flowers.flatMap((f) => flowerWords(f.kind)?.name.toLowerCase() ?? []);
  const here = view.here.map((v) => theVisitor(v.visitorId));
  const parts = view.parts.map((p) => partWords(p).the);
  return [
    "A glade in a wood.",
    view.spring === "full" ? "The spring is full." : "The spring is low.",
    here.length
      ? `${sentence(listed(here))} ${here.length === 1 ? "is" : "are"} here.`
      : "Nobody has been by yet.",
    things.length && `In the glade: ${listed(things)}.`,
    view.openSpots && `${sentence(count(view.openSpots, "open spot", "open spots"))}.`,
    flowers.length && `In bloom: ${listed(flowers)}.`,
    view.meal && `A meal is set out for ${theVisitor(view.meal)}.`,
    parts.length && `Paths lead to ${listed(parts)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}
