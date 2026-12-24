/**
 * The words of the woods ("glade" in the code): the visitors and their stories, the things that pass
 * through, and everything on the Woods page.
 *
 * Rules for these words: the place is called "the woods", and Clearing is the name of the app and of
 * nothing else. The stories may rhyme with what the app is about, but nobody in them gives advice. A
 * visitor is never compared with the person. No visitor ever left because the person was away. "No,
 * thank you" is met as warmly as "yes, please". Nothing here has a price, a limit or a number.
 */
import type {
  FlowerName,
  GladeView,
  OfferAnswer,
  OpenOffer,
  PartName,
  RewardSummary,
  ThingName,
  VisitorName,
} from "@clearing/core/glade";
import { daysBetween } from "@clearing/core";
import type { DateKey, Visit } from "@clearing/core";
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

const listed = (names: string[], and = "and") =>
  names.length < 3
    ? names.join(` ${and} `)
    : `${names.slice(0, -1).join(", ")}, ${and} ${names.at(-1)}`;
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/* ------------------------------------------------------------ what they say */

/** What a visitor says on this visit: the next part of their story, or a small line. */
export function visitText(visit: Pick<Visit, "visitorId" | "chapter" | "line">): string {
  const { story, company, after } = visitorWords(visit.visitorId);
  if (visit.line === undefined) return story[visit.chapter] ?? after[0]!;
  const lines = visit.chapter < story.length ? company : [...after, ...company];
  return lines[visit.line % lines.length]!;
}

/** The speech for this present: another one for the second and the third they bring. */
const present = (visitorId: string, before: number) => {
  const { presents } = visitorWords(visitorId);
  return presents[before % presents.length]!;
};

/** What they say when they have a question. The question is core's `openOffer`. */
export function offerText(
  visitorId: string,
  { kind, thingId, before }: Pick<OpenOffer, "kind" | "thingId" | "before">,
): string {
  const { a, the } = thingWords(thingId);
  return kind === "gives" ? present(visitorId, before).offer(a) : visitorWords(visitorId).asks(the);
}

/** What they say once it is answered. */
export function answerText(
  visitorId: string,
  { kind, before }: Pick<OpenOffer, "kind" | "before">,
  answer: OfferAnswer,
): string {
  if (answer === "passOn") return givenText(visitorId);
  if (answer === "accept") return present(visitorId, before).accepted;
  return kind === "gives" ? present(visitorId, before).declined : visitorWords(visitorId).kept;
}

/** What they say when they are given something, asked for or not. */
export const givenText = (visitorId: string): string => visitorWords(visitorId).given;

/** Give this to core's `respondToOffer` and `passOnThing`, so the notebook keeps the note. */
export const thankYouNote = (visitorId: string, thingId: string): string =>
  visitorWords(visitorId).thanks[thingId as ThingName];

/* ---------------------------------------------------- what a reward brought */

/**
 * What one evening, one practice or one better room brought, in a line or two. Empty when nothing
 * did, or nothing they can go and see. It is read outside the woods, so it says where this is.
 */
export function rewardLine(summary: RewardSummary): string {
  const { springFilled, visitors, evenings, parts, flowers, birds } = summary;
  const parties = listed(visitors.map(theVisitor));
  const came = parties && `${parties} ${visitors.length === 1 ? "has" : "have"} come to drink`;
  const water = [springFilled && "the spring is full", came].filter(Boolean).join(", and ");
  const kinds = flowers.flatMap((f) => flowerWords(f)?.name.toLowerCase() ?? []);
  const gifts = [
    parts.length && `there’s a path to ${listed(parts.map((p) => partWords(p).the))} now`,
    kinds.length && `${listed(kinds)} ${kinds.join() === "heather" ? "has" : "have"} come up`,
    birds && "small birds have come by",
  ]
    .filter(Boolean)
    .join(", and ");
  const looked = evenings && `You’ve looked back on ${count(evenings, "evening", "evenings")}`;
  return [
    water && `In the woods, ${water}.`,
    ...(looked && gifts && water
      ? [`${looked}, and ${gifts}.`]
      : [looked && `${looked}.`, gifts && sentence(`${water ? "" : "in the woods, "}${gifts}.`)]),
  ]
    .filter(Boolean)
    .join(" ");
}

/* -------------------------------------------------------------- the screen */

export const glade = {
  title: "The woods",

  /** The line under the title. Another one each day: see `springLine`. True at any hour. */
  spring: {
    full: [
      "The spring is full. You can hear it from the path.",
      "The spring is full, and so clear that you can see every stone.",
      "The spring is full. There’s a leaf on it, going around.",
      "The spring is running over a little, into the moss.",
      "The spring is full, with the sky in it.",
      "The spring is full. The grass beside it is wet, so somebody has been in.",
      "The spring is full, right up to the ferns.",
      "The spring is full, and talking to itself.",
      "The spring is full, and very cold, if you put a hand in.",
    ],
    low: [
      "The spring is low and quiet. It fills again when you look back on a day.",
      "The spring is low, and you can see where it comes up between the stones. It fills again when you look back on a day.",
      "The spring is low, and there’s moss on the stones. It fills again when you look back on a day.",
    ],
  },
  /** Before anybody has come: what this is, for somebody who came to the app for something else. */
  nobodyYet:
    "This is a picture. It grows a little when you look back on a day, and there’s nothing you have to do with it.",
  /** In the evening, when the spring is low. */
  lookBack: "Look back on today",

  visitors: {
    /**
     * The way to what somebody has to say tonight: the next part of their story, or a small line.
     * When that has been read, what is left is their question.
     */
    read: ({ visitorId, line, seenAt }: Pick<Visit, "visitorId" | "line" | "seenAt">) => {
      const who = theVisitor(visitorId);
      if (seenAt) return `Answer ${who}`;
      return line === undefined ? `Read ${who}’s story` : `Read what ${who} says`;
    },
    /** Beside a visitor whose words are still unread. */
    unread: "Has something to say",
    /** Those have been read, and what they asked is still open. */
    asking: "Has a question for you",
    next: "Next",
    done: "Done",
  },
  stories: {
    title: "Stories so far",
    part: (n: number) => `Part ${n}`,
    /** Which part of which story somebody has with them: "The plan, part 3". */
    next: (title: string, n: number) => `${title}, part ${n}`,
    /** The caption under a visitor's picture, as in a field guide: "Hedgehog". */
    caption: (id: string) => sentence(visitorWords(id).name.replace(/^The /, "")),
    /** Under the caption: how much of the story has been told. */
    far: (heard: number, over: boolean) =>
      over ? "Whole story" : count(heard, "part so far", "parts so far"),
    going: "There’s more to come.",
    over: "That’s the whole story. They still come by.",
  },

  spots: {
    title: "By the spring",
    /** Where these came from. Never how many there is room for: a hint about a home, to some. */
    line: "Now and then a visitor brings something. If you say yes, it stands here.",
  },
  offers: {
    accept: "Yes, please",
    decline: "No, thank you",
    passOn: "Yes, it’s yours",
    keep: "I’d like to keep it",
    needsSpot: "Every spot has something in it already. Either answer is a good one.",
    /** A plain word after each answer, under what the visitor says. */
    accepted: (thingId: string) => `${sentence(thingWords(thingId).the)} is by the spring now.`,
    declined: "The woods stay as they are.",
    passedOn: (thingId: string) =>
      `You gave ${thingWords(thingId).the} away. A note will come in about a week.`,
    kept: (thingId: string) => `${sentence(thingWords(thingId).the)} stays by the spring.`,
  },
  passOn: {
    start: "Give something away",
    which: "What would you like to give away?",
    title: (thingId: string) => `Give ${thingWords(thingId).the} away`,
    line: "It goes to somebody who’s here now. It’s theirs after that.",
    to: (visitorId: string) => `Give it to ${theVisitor(visitorId)}`,
    nobody: "There’s nobody here to give it to yet. It can wait.",
    cancel: "Leave it where it is",
  },
  thankYous: {
    title: "Thank you notes",
    /** One has come in the last days, and the woods say so. */
    come: (visitorId: string) => `A note from ${theVisitor(visitorId)}`,
    about: (thingId: string) => `For ${thingWords(thingId).the}`,
    from: (visitorId: string, thingId: string) =>
      `From ${theVisitor(visitorId)}, for ${thingWords(thingId).the}`,
  },

  /** What they can do here now, if there is anything. What can't be done isn't mentioned. */
  something: {
    title: "Something for the woods",
    /** Under it in the row: "Seed for the birds, a meal, or a path". */
    now: (kinds: ("flowers" | "birds" | "meal" | "paths")[]) =>
      sentence(
        listed(
          kinds.map((kind) => glade[kind].some),
          "or",
        ),
      ),
    /** Where it comes from. Said here and nowhere else. */
    from: "Each day you look back on leaves something to give.",
  },
  flowers: {
    title: "Plant some flowers",
    line: "They bloom for about two weeks.",
    ask: "Which flowers?",
    needs: "Pick some flowers first.",
    some: "flowers",
    button: (id: string) => `Plant ${flowerWords(id).name.toLowerCase()}`,
    done: (id: string) =>
      `The ${flowerWords(id).name.toLowerCase()} ${id === "heather" ? "is" : "are"} in.`,
  },
  birds: {
    title: "Scatter some seed for the birds",
    line: "Small birds come by for about a week.",
    ask: "Scatter some seed for the birds",
    needs: "",
    some: "seed for the birds",
    button: () => "Scatter the seed",
    done: () => "Small birds are here now.",
  },
  meal: {
    title: "Set out a meal",
    line: "Somebody you’ve met will come for it.",
    ask: "Who is the meal for?",
    needs: "Pick who it’s for first.",
    some: "a meal",
    button: (id: string) => `Set out a meal for ${theVisitor(id)}`,
    done: (id: string) =>
      `There’s a meal out for ${theVisitor(id)}, who’ll come the next time the spring fills.`,
  },
  paths: {
    title: "Open a path",
    line: "It leads to another part of the woods, and it stays.",
    ask: "Where does it lead?",
    needs: "Pick a place first.",
    some: "a path",
    button: (id: string) => `Open the path to ${partWords(id).the}`,
    done: (id: string) => `There’s a path to ${partWords(id).the} now.`,
  },
};

/** The line about the spring: another one each day, and none twice in a week when it is full. */
export const springLine = (spring: GladeView["spring"], today: DateKey): string => {
  const lines = glade.spring[spring];
  return lines[daysBetween("2026-01-01", today) % lines.length] ?? lines[0]!;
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
    "A spring in the woods.",
    view.spring === "full" ? "It’s full." : "It’s low.",
    here.length
      ? `${sentence(listed(here))} ${here.length === 1 ? "is" : "are"} here.`
      : "Nobody has been by yet.",
    things.length && `Beside it: ${listed(things)}.`,
    flowers.length && `In bloom: ${listed(flowers)}.`,
    view.birds && "Small birds are looking for seeds in the grass.",
    view.meal && `A meal is set out for ${theVisitor(view.meal)}.`,
    parts.length && `Paths lead to ${listed(parts)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}
