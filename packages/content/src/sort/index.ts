/** Every word in the Sort session (S4). */
import { formatDate, howItWent, UNTIL_I_STOP, VERY_HARD_END } from "@clearing/core";
import type {
  Belief,
  DateKey,
  HowItWent,
  PilesSaid,
  Rating10,
  SortCategory,
  SortPile,
  SortSession,
  SortSuggestion,
  WayOut,
} from "@clearing/core";
import { flowWords, onDay } from "../pause";
import type { Labels } from "../pause";
import { beliefOptions } from "../reframes";
import { leavingName, leavingWords } from "./leaving";

export * from "./leaving";
export { fromWhere, saysWhere, theThing } from "./naming";

/* ------------------------------------------------------------- lists of choices */

/** "A bit of everything" is first and chosen. The rest are in the order of core's ladder. */
export const categoryLabels: Labels<SortCategory> = {
  mixed: { label: "A bit of everything", detail: "Whatever is in that spot" },
  rubbish: { label: "Trash", detail: "Wrappers, broken bits, empty bottles" },
  junkMail: { label: "Junk mail", detail: "Flyers, old catalogs, envelopes" },
  packaging: { label: "Boxes and packaging", detail: "Cardboard, jars, bags, wrapping" },
  expiredFood: { label: "Expired food", detail: "Cans, spices, the back of the fridge" },
  clothes: { label: "Clothes", detail: "Things that don’t fit, spares, old shoes" },
  newThings: {
    label: "Parcels and new things",
    detail: "Unopened boxes, things with the tags on",
  },
  kitchen: { label: "Kitchen things", detail: "Mugs, pans, lids, gadgets" },
  papers: { label: "Papers", detail: "Letters, bills, receipts, magazines" },
  books: { label: "Books", detail: "Read, started, or saved for one day" },
  electronics: { label: "Cables and electronics", detail: "Chargers, old phones, remotes" },
  tools: { label: "Tools and hardware", detail: "Screws, spare parts, hand tools" },
  craft: { label: "Craft and hobby things", detail: "Yarn, fabric, kits, fishing gear" },
  furniture: { label: "Furniture", detail: "A chair to fix, a spare table, lamps" },
  gifts: { label: "Gifts", detail: "Things people gave you" },
  keepsakes: { label: "Keepsakes", detail: "Photos, letters, things that were someone’s" },
};
export const pileLabels: Labels<SortPile> = {
  keep: { label: "Keep", detail: "It stays, and gets a place." },
  letGo: { label: "Let go", detail: "Donate, send back, give, recycle or trash." },
  maybe: { label: "Maybe", detail: "Not sure yet. A box with a date." },
};
export const wayLabels: Labels<WayOut> = {
  donate: { label: "Donate it" },
  return: { label: "Send it back, or take it to the store" },
  recycle: { label: "Recycle it" },
  bin: { label: "Put it in the trash" },
  giveTo: { label: "Give it to someone" },
  putOut: { label: "Post it for free, or put it out with a sign" },
  sell: { label: "Sell it", detail: "If it hasn’t sold by that day, you can donate it." },
};

/** What a day says about the piles of a sort (`pilesSaid` in core). */
export const pileWords = {
  /** Their own words for it, or where it came from. The basket is still there: some of it left. */
  out: ({ what, from }: Pick<PilesSaid, "what" | "from">) => what || pileWords.some(from),
  some: (from: string) => (from ? `Some things from “${from}”` : "Some things you sorted"),
  keptToo: "You kept some too.",
};

export const minutesLabel = (minutes: number) =>
  minutes === UNTIL_I_STOP ? "Until I stop" : `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;

/** Why this length is on offer. It is an offer: once they pick another, it goes away. */
export function suggestionLine({ minutes, reason, idea }: SortSuggestion): string {
  switch (reason) {
    case "first":
      return "Two minutes is enough to see what it’s like.";
    case "afterShort":
      return "You’ve done two minutes. Ten is a good next size.";
    case "again":
      return "The same again is a good plan. Things tend to settle when you repeat them.";
    case "longer":
      return `The last two like this ended fairly calm. If you like, try ${minutesLabel(minutes)} this time.`;
    case "harder":
      return `The last two like this ended fairly calm. If you like, the next kind to try is ${kindInside(idea ?? "mixed")}.`;
    case "shorter":
      return "A shorter one this time, if you like.";
    case "gentler":
      return "Last time was a hard one, so here’s a shorter one. That isn’t going backward.";
    case "easeIn":
      return "Here’s a short one to ease back in.";
  }
}
const kindInside = (category: SortCategory) => categoryLabels[category].label.toLowerCase();

/* ---------------------------------------------------------------------- places */

/** What a spot is called: their words for it, or the room it is in. Blank when they gave neither. */
export const placeName = (place: { area: string }, roomName?: string) =>
  place.area.trim() || roomName?.trim() || "";

/** "3 minutes so far". */
const soFar = (minutes: number) =>
  minutes < 1 ? "Under a minute so far" : `${minutesLabel(minutes)} so far`;

/** A spot they began and left (`startedPlaces` in core), wherever it is offered. The name is its title. */
export const startedWords = {
  /** Over the list in the next sort. */
  title: "Continue with",
  /** Under the name, where they pick an area and in its room. It asks nothing. */
  line: ({ minutes }: { minutes: number }) =>
    minutes < 1 ? "Started, under a minute so far" : `Started, ${soFar(minutes)}`,
  /** The same number after "You started sorting". */
  soFar: ({ minutes }: { minutes: number }) => `${soFar(minutes)}.`,
  finished: (name: string) => `“${name}” is finished`,
  /** Once it is off the list. */
  gone: (name: string) => `“${name}” is off this list.`,
  putBack: "Put it back",
};

/** What they wrote after a sort, each under the question it answers. */
export const sortNotes = ({ hardest, easier }: Pick<SortSession, "hardest" | "easier">) =>
  [
    { label: sortWords.notes.hardestLabel, text: hardest.trim() },
    { label: sortWords.notes.easierLabel, text: easier.trim() },
  ].filter((note) => note.text);

/* --------------------------------------------------------------------- the steps */

export const sortWords = {
  ...flowWords,
  resume: {
    title: "You started sorting",
    /** What they did there is kept either way, and the spot is on the list where they pick one. */
    body: "If you pick another spot, this one will wait for you.",
    /** For one they put down while sorting: a new, short start (`sortMinutes` in core). */
    carryOnFor: (minutes: number) =>
      minutes === UNTIL_I_STOP ? "Continue" : `Continue for ${minutesLabel(minutes)}`,
    carryOn: "Continue",
    startOver: "Pick another spot",
  },
  /** For one that never got as far as sorting: with a name for the spot, and without. */
  resumeEarly: {
    picked: "You picked a spot",
    title: "You were about to sort",
    carryOn: "Continue",
    startOver: "Start over",
  },

  area: {
    title: "Pick one small area",
    help: "A bag, a shelf or the corner of a table, with clear floor to stand on. Ask first about anything that isn’t yours.",
    areaLabel: "Where?",
    areaPlaceholder: "Such as a drawer",
    roomLabel: "Which room is it in?",
    /** "10 minutes, a bit of everything": one row, with the way to change both. */
    size: (minutes: number, category: SortCategory) =>
      `${minutesLabel(minutes)}, ${kindInside(category)}`,
    change: "Change",
    /** What the row says to someone who listens. */
    changeSize: (size: string) => `Change: ${size}`,
    sizeTitle: "How long, and what kind?",
    minutesLabel: "About how long?",
    categoryLabel: "What kind of things?",
    sizeDone: "Done",
  },
  guess: {
    /** Over the title: "Workbench, 10 minutes". */
    over: (name: string, minutes: number) =>
      !name
        ? minutesLabel(minutes)
        : `${name}, ${minutes === UNTIL_I_STOP ? "until I stop" : minutesLabel(minutes)}`,
    title: "Guess how it will feel",
    help: "How uncomfortable will it be? You can also start without a guess.",
    ratingLabel: "Your guess",
    low: "not at all",
    high: "the most I can imagine",
    next: "Start sorting",
  },
  /** Up for ten minutes or more, and read from a step away. */
  sorting: {
    title: "Put each thing in a pile",
    /** Nothing is pressed here for each thing, and the floor stays clear. */
    help: "You do this on a table or a bed. Come back here when you’re done.",
    /** What the list of the three is called, for whoever can't see it. */
    pilesLabel: "The three piles",
    /** Under the three, for a home with more people in it. */
    notYours: { label: "Not yours", detail: "Put it aside, and ask." },
    timeSpoken: soFar,
    pausedAt: (minutes: number) => (minutes < 1 ? "Paused" : `Paused at ${minutesLabel(minutes)}`),
    pauseTime: "Pause",
    startTime: "Continue",
    /** Takes the place of the title once the time they picked has gone by. Said aloud as well. */
    timeReached: {
      title: (minutes: number) => `That’s your ${minutesLabel(minutes)}`,
      help: "Stop here, or keep going if you want to.",
    },
    /** The same, an hour in, whatever they had picked. It stays true for as long as they go on. */
    hourIn: {
      title: "That’s over an hour",
      help: "Sit down for a bit, and drink some water. Then stop here, or keep going if you want to.",
    },
    helpWith: {
      open: "A few tips",
      detail: "And what to be careful with",
    },
    stuck: "I’m stuck on one thing",
    done: "I’m done sorting",
    tooMuch: {
      open: "It’s too much right now",
      title: "You can stop here",
      body: "Put down whatever is in your hand. Nothing else has to be decided today. Stopping counts the same as finishing.",
      stop: "Stop for today",
      /** Stops the time and leaves the screen up. */
      rest: "Take a break",
    },
  },
  /** One thing they can't decide about, in the middle of a sort. */
  stuck: {
    ask: "What makes it hard?",
    /** Two that are about a thing, and not about how it feels: what to do with it. */
    paid: {
      label: "I paid for it",
      detail: "Or I could still send it back",
      title: "It may still go back",
      body: "With its tags or its box, a store often takes it back. Put it with Let go, and pick “Send it back”. After the last day the money is spent, whether the thing stays or goes.",
    },
    notMine: {
      label: "It isn’t mine",
      detail: "It belongs to someone else",
      title: "Put it aside, and ask",
      body: "What happens to it is up to them. Put it to one side, and go on to the next thing.",
      done: "I’ve put it aside",
    },
    /** Never further than one press away: see `keepFirst` in screens/sort/stuck-sheet. */
    keep: {
      title: "You can keep this",
      body: "Put it with the things that stay, and go on to the next one. Keeping it is a decision too.",
    },
  },
  after: {
    title: "How was it?",
    help: "How uncomfortable did it get, and how is it now?",
    peakLabel: "Hardest moment",
    endLabel: "Right now",
    low: "not at all",
    high: "the most I can imagine",
    /** Down to the page for it, for whoever wants to write. */
    write: {
      title: "Write a few words about it",
      detail: "What was hardest, what was easier",
    },
    /** Under the glasses while the second is still high (`isStillHard`), with a link to Help. */
    stillHard: "That’s a lot to be feeling. Take your time. There’s help here if you want it.",
    helpLink: "See ways to get help",
  },
  piles: {
    title: "Which piles do you have?",
    /** A box to tick. Not there after "too much": then the spot is kept anyway. */
    unfinished: "There’s more to do here",
    unfinishedDetail: "This spot will be offered again.",
  },
  notes: {
    title: "What did you notice?",
    /** Where it goes is said, because that is where they will look for it. */
    help: "What you write is kept with this day and with the room.",
    /** Where they didn't say which room. */
    helpNoRoom: "What you write is kept with this day.",
    hardestLabel: "What was hardest?",
    hardestPlaceholder: "Such as a blue cup",
    easierLabel: "What was easier than you expected?",
    easierPlaceholder: "Such as odd socks",
    beliefsLabel: "What made it hard? Pick any that fit.",
    save: "Save",
  },
  plan: {
    title: "The let-go pile",
    help: "It’s easier to take it out soon.",
    whenLabel: "When?",
    wayLabel: "How does it leave?",
    whatLabel: "What’s in it, in a word or two?",
    whatPlaceholder: "Such as old towels",
    today: "Today",
    tomorrow: "Tomorrow",
    week: "In a week",
    ownDate: "Pick a day",
    next: "Save the plan",
    /** On a press of the button above before there is a way out. */
    missing: "Pick how it leaves first.",
    skip: "No plan for now",
    /** For something that goes back to a store. */
    backBy: {
      add: leavingWords.lastDay.add,
      title: leavingWords.lastDay.title,
      set: (day: DateKey) => `It can go back until ${formatDate(day)}.`,
      note: "Clearing brings it up the day before.",
      remove: leavingWords.lastDay.remove,
    },
    /** A part of the pile that leaves another way than the rest. */
    other: {
      open: "Some of it goes another way",
      title: "What goes another way?",
      whatLabel: "What is it?",
      whatPlaceholder: "Such as the blue dress",
      /** For one without a name. */
      some: "Some of it",
      /** On the row of one that is there already, for someone who listens. */
      change: (what: string) => `Change: ${what}`,
      save: "Add it",
      saveChange: "Save",
      remove: "Remove it",
    },
  },
  maybe: {
    title: "The Maybe box",
    help: "Close it and put it out of the way. You’ll be asked about it on its day.",
    next: "Save the box",
    skip: "No box this time",
  },
  /** The last page: the glasses they gave, and one line. */
  done: {
    /** The guess and what happened, as glasses of water. */
    guess: "Your guess",
    hardest: "Hardest moment",
    now: "Right now",
    /** After "too much", when nothing has been asked. */
    piles: { title: "Say which piles you have", detail: "Where they go, and how it felt" },
    another: "Do another",
    stop: "Stop for today",
    button: "Done",
  },
};

/* ------------------------------------------------------------------- the finish */

/** What happened, said plainly whichever way it went: the guess first, then where it got to. */
export const howItWentLine = ({ predicted, peak, end, eased }: HowItWent): string =>
  [guessedLine(predicted, peak), end === null || !eased ? "" : landed(eased, end)]
    .filter(Boolean)
    .join(" ");

/**
 * The same for a saved sort, on any page of any day: the end of the sort, the look-back, the
 * notebook. A hard one gets the kinder words everywhere. Blank when they never said how it was.
 */
export function sortFeltLine(sort: Pick<SortSession, "predicted" | "peak" | "end">): string {
  const went = howItWent(sort);
  return went ? howItWentLine(went) : "";
}

/** Their guess beside the hardest moment, for a page with room for no more than that. */
export function guessedLine(guess: Rating10 | null, hardest: Rating10): string {
  if (guess === null) return `The hardest moment was ${hardest}.`;
  if (hardest < guess)
    return `You guessed ${guess}. The hardest moment was ${hardest}, so it was easier than you expected.`;
  if (hardest === guess) return `You guessed ${guess}, and that’s what the hardest moment was.`;
  return `You guessed ${guess}, and it got up to ${hardest}. It was harder than you expected, and that’s worth knowing.`;
}

/** From here up, a number at the end is still a lot to feel, and the words don't call it easy. */
const STILL_A_LOT = 5;

/** Nothing here makes a small step sound like a big one, or a high number sound like calm. */
function landed(eased: NonNullable<HowItWent["eased"]>, end: Rating10): string {
  const high = end >= STILL_A_LOT;
  switch (eased) {
    case "lot":
      return high
        ? `It had come down to ${end} by the end. It often goes on easing after you stop.`
        : `By the end it had come down to ${end}.`;
    case "little":
      return high
        ? `It eased a little, to ${end}. That’s still a lot to feel. It often goes on easing after you stop.`
        : `It eased a little, to ${end}.`;
    case "stayed":
      return high
        ? "It was still there at the end. Sometimes it takes longer than one sort to ease, and you stayed with it."
        : end
          ? "It stayed about there."
          : "";
    case "rose":
      return high
        ? "It was at its hardest at the end. That can happen when you’re tired, and stopping was a good choice."
        : "It was at its hardest at the end.";
  }
}

/** What it did by the end, or how it was next to the guess, in one line under the glasses. */
function underGlasses({ predicted, peak, end, eased }: HowItWent): string {
  const high = (end ?? 0) >= STILL_A_LOT;
  if (eased === "lot" || eased === "little")
    return high
      ? "It got easier before you stopped. It often goes on easing after."
      : "It got easier before you stopped.";
  if (eased === "rose" || (eased === "stayed" && high))
    return "It was still there when you stopped. It often eases after.";
  if (predicted === null || predicted === peak) return "";
  return peak < predicted ? "It was easier than you guessed." : "It was harder than you guessed.";
}

type Finished = Pick<
  SortSession,
  "area" | "predicted" | "peak" | "end" | "letGoPlan" | "letGoWhat" | "maybeBoxId"
>;

/**
 * The last screen: the same title whatever was kept or let go, and one line. The line is about how it
 * was, or without that about what they have planned. `rest`: they stopped because it was too much.
 */
export function sortFinish(
  session: Finished,
  today: DateKey,
  { rest = false, boxOn }: { rest?: boolean; boxOn?: DateKey } = {},
): { title: string; line: string; offerHelp: boolean } {
  const went = howItWent(session);
  if (isStillHard(session.end))
    return {
      title: "That was a hard one",
      line: "Be easy on yourself now, or call someone. The next one can be smaller.",
      offerHelp: true,
    };
  const title = rest ? "That’s enough for today" : "That’s this one done";
  const line = went
    ? underGlasses(went)
    : planned(session, today, boxOn) ||
      (rest ? "You stopped when you needed to. The piles can wait." : "");
  return { title, line, offerHelp: false };
}
export const isStillHard = (end: Rating10 | null): boolean => end !== null && end >= VERY_HARD_END;

/** "The jars and lids go out tomorrow." */
function planned(
  { area: name, letGoPlan, letGoWhat: what = "" }: Finished,
  today: DateKey,
  boxOn?: DateKey,
): string {
  if (letGoPlan) {
    const { name: it, many } = leavingName({ from: "sort", what, name });
    return `${it.charAt(0).toUpperCase()}${it.slice(1)} ${many ? "go" : "goes"} out ${onDay(letGoPlan.when, today)}.`;
  }
  return boxOn ? `Your Maybe box comes up ${onDay(boxOn, today)}.` : "";
}

/* ------------------------------------------------------- tips and reasons, by kind */

const TIPS = [
  "Take from the top of a pile. Leave anything heavy, or higher than your shoulder.",
  "If it’s the same kind of thing as the last one, use the same answer.",
  "If you go around in circles on something, it’s a Maybe.",
  "Feeling bad for a while is normal. It tends to rise, and then ease.",
];
const TIPS_FOR: Partial<Record<SortCategory, readonly string[]>> = {
  clothes: [
    "Go by what fits you now, and what you like to wear.",
    "If it still has its tags, look up whether it can go back.",
  ],
  papers: [
    "Start with envelopes, flyers, and anything you have twice.",
    "Keep IDs, tax papers and anything from a court or a landlord together in one folder.",
    "Papers with your name and numbers on them go in a bag to shred.",
  ],
  newThings: [
    "Open the parcels first, and keep each receipt with its thing.",
    "Leave the tags on, and keep the box, until you’ve decided.",
    "Look up the last day it can go back.",
  ],
};
/** Those for the kind of thing they are sorting come first. */
export const sortTips = (category: SortCategory): readonly string[] => [
  ...(TIPS_FOR[category] ?? []),
  ...TIPS,
];

type Reason = { value: Belief | "paid" | "notMine"; label: string; detail?: string };
const DETAIL_FOR: Partial<Record<SortCategory, Partial<Record<Belief, string>>>> = {
  clothes: {
    emotional: "Who I was when I wore it",
    responsibility: "It’s still good, or it might fit again",
    repair: "It needs a button, or a hem",
  },
  papers: { responsibility: "I might need it one day", memory: "It’s in someone’s handwriting" },
  newThings: { responsibility: "It’s still good, and I haven’t used it" },
};
/** Nobody mends a letter, or a thing that is new. */
const NOT_FOR: Partial<Record<SortCategory, readonly string[]>> = {
  papers: ["repair", "paid"],
  newThings: ["repair"],
};

/** What can make one thing hard, for the kind they are sorting. New things were paid for: that first. */
export function sortReasons(category: SortCategory): Reason[] {
  const { paid, notMine } = sortWords.stuck;
  const extra = (value: "paid" | "notMine", { label, detail }: typeof paid | typeof notMine) => ({
    value,
    label,
    detail,
  });
  const feelings: Reason[] = beliefOptions("home").map((reason) => ({
    ...reason,
    detail: DETAIL_FOR[category]?.[reason.value] ?? reason.detail,
  }));
  const itself = extra("paid", paid);
  const all = category === "newThings" ? [itself, ...feelings] : [...feelings, itself];
  return [...all, extra("notMine", notMine)].filter(
    ({ value }) => !NOT_FOR[category]?.includes(value),
  );
}

/** A sort they left before the sorting: "You picked a spot", when they had named one. */
export const resumeTitle = (draft: { trail: readonly string[] }, name: string): string =>
  draft.trail.includes("sorting")
    ? sortWords.resume.title
    : name
      ? sortWords.resumeEarly.picked
      : sortWords.resumeEarly.title;
