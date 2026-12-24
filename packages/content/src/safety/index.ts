/**
 * Words for the safety check (S9, X1, F15). Calm and practical. Every fact and every fix here rests
 * on a source listed by item in docs/research/safety-sources.md; change both together.
 *
 * The fixes are written for an older person who may be alone: feet on clear floor, one thing at a
 * time, nothing heavy, nothing above the shoulder.
 */
import { formatDate } from "@clearing/core";
import type { DateKey, SafetyAnswer, SafetyItem, SafetyState } from "@clearing/core";

export { letterWords } from "./letter";

interface Item {
  /** Its one name: in the list and over its page, in Rooms, on Today and in print. */
  name: string;
  /** The same thing inside a sentence: "To fix: the path to the door". */
  thing: string;
  /** What is true once it is right, for somebody else to read. */
  right: string;
  /** One question about one thing, for a plain yes or no. */
  question: string;
  /** What a yes says. Nearly always that it's right, and for some that it isn't. */
  yes?: "ok" | "problem";
  help?: string;
  why: string;
  /**
   * First things to do, in order. Each is shown by itself, so each reads right by itself, and its
   * first sentence is the thing to do. Each can be finished: "This is done". None for a letter: what
   * there is to do about it depends on who it is from, and is in ./letter.
   */
  fixes: string[];
  /** Under the step, in place of `careful.first`. Null for an alarm or a letter: nothing to move. */
  careful?: string | null;
  /** What keeps it safe from then on. */
  keep?: string[];
  /** When to call someone, and who. */
  call: string;
  /** A number worth a button of its own. Never 911: nobody may dial that with a slip of the finger. */
  phone?: { label: string; number: string };
  /** The label for "this isn't in my home", where that is possible. */
  none?: string;
}

const items: Record<SafetyItem, Item> = {
  exits: {
    name: "The way out",
    thing: "the way out",
    right: "Two ways out open all the way.",
    question: "Are there two ways out of your home that open all the way?",
    help: "A window counts, if you could get out of it safely.",
    why: "In a fire there can be very little time. A clear way out helps you leave, and helps firefighters reach you.",
    fixes: [
      "Open your front door. Move what stops it from opening all the way.",
      "Clear the floor in front of your front door, as wide as the door.",
      "Pick a second way out, a door or a window. Check that it opens all the way, and clear the floor in front of it.",
    ],
    keep: ["Let nothing stand in front of either way out, even for a minute."],
    call: "Your fire department has a non-emergency number. Ask if someone can look at your ways out with you, most of all if you live upstairs or have one door. In a fire, get out first, then call 911, and don’t go back in.",
  },
  paths: {
    name: "The path to the door",
    thing: "the path to the door",
    right: "The paths to the bathroom and the front door are clear.",
    question:
      "Can you walk from your bed to the bathroom and the front door without stepping over things?",
    why: "Things on the floor are easy to trip on, most of all in the dark.",
    fixes: [
      "Clear the path from your bed to the bathroom. Move what’s yours to one side, and ask first about the rest. Boxes can stay closed.",
      "Clear the path from your bed to the front door. Move what’s yours to one side, and ask first about the rest.",
      "Make both paths wide enough to walk straight, without turning sideways.",
      "Pick up rugs that slide, and tuck cords along the wall.",
      "Put a night light between your bed and the bathroom.",
    ],
    call: "If a pile is tall or leans over the path, don’t move it by yourself. Ask someone to help you. If you’ve fallen lately, tell your doctor.",
  },
  heaters: {
    name: "The heaters",
    thing: "the heaters",
    right: "Nothing that could burn is near a heater.",
    question: "Is there anything within 3 feet of a heater that could burn?",
    yes: "problem",
    help: "3 feet is about one big step. Space heaters, radiators, fireplaces, wood stoves, the furnace and the water heater all count. Medical oxygen needs 5 feet.",
    why: "Paper, cloth and boxes can catch fire when they are too close to heat.",
    fixes: [
      "Turn off any space heater, or let the fire go out. Let it cool before you move anything near it.",
      "Move paper, clothes, bedding and boxes 3 feet away from anything that gives off heat.",
      "If you use a space heater, plug it straight into the wall, never into an extension cord or power strip.",
    ],
    keep: [
      "Turn space heaters off when you leave the room and when you go to sleep.",
      "Never use the oven or stove to heat your home.",
      "If you use oxygen at home, keep it 5 feet from heat and flames. Never smoke near it, even when it’s turned off.",
    ],
    call: "If you can’t clear the space today, leave space heaters and fires off. If that leaves you cold, call 211 and ask about help with heating.",
    phone: { label: "Call 211 about heating", number: "211" },
    none: "I don’t have any of these",
  },
  stove: {
    name: "The stove",
    thing: "the stove",
    right: "The stove is clear.",
    question: "Is there anything on or near the stove that could burn?",
    yes: "problem",
    help: "Such as paper, bags, towels or curtains.",
    why: "Things on or near a stove can catch fire. A clear stove means a hot meal at home.",
    fixes: [
      "With the burners off and cool, take everything off the stovetop.",
      "With the oven off and cool, take everything out of it.",
      "Move paper, bags, towels and curtains 3 feet back from the stove.",
    ],
    keep: ["Keep it clear, even on days you don’t cook.", "When you do cook, stay in the kitchen."],
    call: "If you smell gas, leave right away. Don’t touch light switches or use your phone inside. Call 911 once you are well away. If the stove is broken, call a repair person, or your landlord if you rent.",
    none: "I don’t have a stove",
  },
  alarms: {
    name: "The smoke alarms",
    thing: "the smoke alarms",
    right: "The smoke alarms work.",
    question: "Is there a working smoke alarm on every floor and near where you sleep?",
    help: "Working means it beeps when you press the test button.",
    why: "An alarm can wake you while there is still time to get out.",
    fixes: [
      "Press the test button on each alarm. If you can’t reach it, ask someone. Please don’t climb.",
      "Have the battery changed in any alarm that stays silent. Test it again. If it still doesn’t beep, it needs replacing.",
      "Look for the date on the back of each alarm. It needs replacing after 10 years.",
      "Have a carbon monoxide alarm on every floor too.",
    ],
    careful: null,
    keep: ["Test them once a month."],
    call: "Some fire departments put up smoke alarms for free. Call their non-emergency number and ask.",
  },
  outlets: {
    name: "The outlets and cords",
    thing: "the outlets and cords",
    right: "The outlets and cords are in good shape.",
    question: "Is any outlet or cord warm, cracked, sparking or covered?",
    yes: "problem",
    help: "Covered means under a rug or a pile.",
    why: "A cord that is worn, pinched or overloaded can start a fire.",
    fixes: [
      "Take paper, clothes and rugs off cords and outlets.",
      "Stop using any cord that is cracked, frayed or warm.",
      "Plug big things, like a fridge or a heater, straight into the wall.",
      "Stop using any outlet that is warm or sparks.",
    ],
    call: "Have an electrician look at a warm or sparking outlet, or tell your landlord if you rent. If you see smoke or flames, get out and call 911.",
  },
  stairs: {
    name: "The stairs",
    thing: "the stairs",
    right: "The stairs are clear.",
    question: "Can you go up and down your stairs without stepping over things?",
    why: "A clear step, a rail and a light help you keep your footing. Stairs may also be your way out.",
    fixes: [
      "Clear the lower half of the stairs, one step at a time. Sit down to do it if that feels steadier.",
      "Clear the upper half of the stairs, one step at a time, with one hand free for the rail.",
      "Use a light you can switch on at the top and at the bottom of the stairs.",
    ],
    keep: [
      "Carry small loads, so you can hold the rail and see your feet.",
      "Let nothing wait on the stairs, even for a minute.",
    ],
    call: "Ask someone to fix a loose rail, a loose step or torn carpet. Ask them to change any bulb you can’t reach from the floor.",
    none: "I don’t have stairs",
  },
  water: {
    name: "The water",
    thing: "the water",
    right: "The water runs, and nothing leaks.",
    question: "Do you have a leak, a damp patch, or no running water?",
    yes: "problem",
    why: "Damp things can grow mold within a day or two. Water near electricity is dangerous.",
    fixes: [
      "Put a bucket under a drip, and move paper and cloth away from the wet.",
      "Dry what got wet, within a day or two if you can.",
      "Check for damp under the sinks and around the toilet.",
    ],
    careful: "Stay away from any water that is near outlets, cords or lights.",
    call: "Call a plumber for a leak or if the water is off, or your landlord if you rent. If water has reached outlets or lights, call an electrician before you go near it. If there’s mold and you have asthma, allergies, lung trouble or a weak immune system, let someone else clean it up.",
  },
  bathroom: {
    name: "The bathroom",
    thing: "the bathroom",
    right: "The toilet, the sink, and the tub or shower can be used.",
    question: "Can you use your toilet, your sink, and your tub or shower?",
    why: "Being able to wash and use the toilet at home keeps you well.",
    fixes: [
      "Clear the toilet, and the floor around it.",
      "Clear the sink, so you can wash your hands.",
      "Clear the tub or shower, one bag at a time.",
      "Put a mat that won’t slip in the tub or shower.",
    ],
    call: "If the toilet doesn’t work, call a plumber today, or your landlord if you rent. If you can’t pay for one, call 211. Until it’s fixed, ask someone nearby if you can use theirs. Ask someone to put up grab bars too.",
  },
  bed: {
    name: "The bed",
    thing: "the bed",
    right: "The bed is clear to sleep in.",
    question: "Can you lie flat in your own bed?",
    why: "A good night’s sleep makes every other step easier.",
    fixes: [
      "Clear the side of the bed you get out of, down to the floor.",
      "Clear enough of the bed to lie flat. What was on it can go in a box for another day.",
      "Put a lamp, your glasses and a phone where you can reach them from the bed.",
    ],
    keep: ["Keep heaters and candles away from the bed, and never smoke in it."],
    call: "If the bed is broken, or you can’t get to it, ask someone to help you clear the way.",
  },
  housing: {
    name: "A letter about your home",
    thing: "the letter about your home",
    right: "The letter about the home is answered.",
    question: "Do you have a letter or a warning about your home?",
    yes: "problem",
    help: "From a landlord, a city or county, or a court.",
    why: "A letter with a day in it is easier to deal with early, and there is often help.",
    fixes: [],
    careful: null,
    call: "Call a legal aid office as soon as you can. You may qualify for free help. A HUD housing counselor can help too, at 800-569-4287.",
    phone: { label: "Call a housing counselor", number: "800-569-4287" },
  },
};

/** The page has one name, before the first answer and after it. */
const TITLE = "Your safety list";
/** "the stove", "the stove and one more", "the stove and 2 more": names in the middle of a line. */
const andMore = (first: string, more: number) =>
  !more ? first : `${first} and ${more === 1 ? "one" : more} more`;

/**
 * The answers to one question, in the order they stand there. What is stored says whether the thing
 * is right, so for a question about trouble a yes is stored as a problem.
 */
export function safetyAnswers(item: SafetyItem): { value: SafetyAnswer; label: string }[] {
  const { yes = "ok", none } = items[item];
  return [
    { value: yes, label: "Yes" },
    { value: yes === "ok" ? "problem" : "ok", label: "No" },
    { value: "unsure", label: "I’m not sure" },
    ...(none ? [{ value: "na" as const, label: none }] : []),
  ];
}
/** The words they picked, for the row that shows an answer they gave. */
export const safetyAnswerSaid = (item: SafetyItem, answer: SafetyAnswer): string =>
  safetyAnswers(item).find((a) => a.value === answer)?.label ?? "";

const LONG = { month: "long", day: "numeric", year: "numeric" } as const;
/** How many there are in the list, in words. A letter is not a place at home. */
const PLACES = "There are ten places to look at. It takes a few minutes.";
/** The way to the questions that have no answer yet. */
const ANSWER = "Answer the questions";

export const safetyWords = {
  title: TITLE,
  /** Under the title, where rooms are listed. */
  row: {
    start: PLACES,
    fix: (item: SafetyItem, more: number) => `To fix: ${andMore(items[item].thing, more)}`,
    /** The only thing open is a letter. */
    letter: items.housing.name,
    unsure: (item: SafetyItem, more: number) => `Worth a look: ${andMore(items[item].thing, more)}`,
    /** Some questions haven't been asked. */
    unasked: (item: SafetyItem, more: number) =>
      `Not looked at yet: ${andMore(items[item].thing, more)}`,
    fine: "Nothing to fix right now",
  },
  intro: {
    title: TITLE,
    body: `${PLACES} Where something needs fixing, you’ll get one small step at a time, and who to call.`,
    privacy:
      "Your answers stay on this device unless you back them up. The phone numbers are for the US.",
    skip: "Skip any question, or stop whenever you like.",
    button: "Start",
  },
  items,
  whyTitle: "Why it matters",
  callTitle: "When to call someone",
  /** On the button, while there is no answer. */
  needs: "Pick the one that fits, or skip it.",
  needsOne: "Pick the one that fits.",
  finish: "See my list",
  /** Under one question asked on its own. */
  save: "Save",

  careful: {
    /** The one line under a step. */
    first: "Keep your feet on clear floor. Never climb or lean on a pile.",
    /** Folded away under it, with the rest and with `found`. */
    title: "Before you move anything",
    stop: "If you feel faint or your chest hurts, stop and call 911, or your local emergency number.",
    items: [
      "Ask first about anything that isn’t yours.",
      "Take things from the top of a pile.",
      "Leave anything heavy, or higher than your shoulder, for when someone is with you.",
      "Keep a phone in your pocket.",
      "Stop when you’re tired.",
    ],
  },

  /**
   * Things that turn up in a pile and can hurt someone, or can't be got back. Folded away in Sort
   * and before the first steps here.
   */
  found: {
    title: "Things to be careful with",
    items: [
      {
        what: "Papers that matter",
        how: "Keep IDs, birth and marriage papers, wills, deeds, tax and medical papers, and anything with a date to answer. If you can’t tell, keep it until you can ask someone.",
      },
      {
        what: "Medicine",
        how: "Ask a pharmacist before you let go of any you take. Some pharmacies take back the rest.",
      },
      {
        what: "Needles",
        how: "Don’t touch the point. Never put one loose in the trash or recycling. A pharmacist can tell you where they go.",
      },
      {
        what: "Cleaners, paint and chemicals",
        how: "Never mix them or pour them out. Leave them in the containers they came in, and ask your town where they go. If someone swallows some, or feels sick from it, Help has the number for Poison Help.",
      },
      {
        what: "Rechargeable batteries, and things with one inside",
        how: "Keep them out of the trash and the recycling, because they can start a fire. Put tape over the ends and take them to a place that collects batteries.",
      },
      {
        what: "A gun or ammunition",
        how: "Leave it where it is and keep other people away. Call the police on their everyday number, not 911, and ask what to do.",
      },
      {
        what: "Mouse or rat droppings",
        how: "Don’t sweep or vacuum them. Open the windows and leave the room for 30 minutes. Then put on gloves, soak them with disinfectant for 5 minutes, and wipe them up. If there are a lot, ask your health department first.",
      },
      {
        what: "Mold",
        how: "If you have asthma, allergies, lung trouble or a weak immune system, let someone else clean it up. If you do it, wear gloves and an N95 mask. Never mix bleach with another cleaner.",
      },
      {
        what: "Cans that bulge or leak",
        how: "Don’t open them or taste what’s inside. They can go in the trash.",
      },
    ],
  },

  list: {
    title: TITLE,
    /** Over the rows. What they answered is on the page of each. */
    state: {
      unsure: "Worth a look",
      unanswered: "Not asked yet",
      fixed: "Fixed",
      na: "Not in my home",
    } satisfies Partial<Record<SafetyState, string>>,
    /** `open`: not sure, or not asked yet. */
    summary({ problems, unsure, unasked }: Record<"problems" | "unsure" | "unasked", number>) {
      if (problems + unsure > 1) return "The first one is enough for now.";
      if (problems) return "One thing to do.";
      if (unsure) return "One thing is worth a look.";
      return unasked ? "What you’ve looked at so far is fine." : "Nothing needs fixing right now.";
    },
    /** The button on the first thing that is open, before its first step is done and after. */
    start: "Start",
    goOn: "Continue",
    look: "Take a look",
    /** Over the others that aren't right. */
    then: "Then, when you’re ready",
    /** Under "Not asked yet": "The stairs, the heaters and the bed." */
    names(which: readonly SafetyItem[]): string {
      const things = which.map((item) => items[item].thing);
      const last = things.pop() ?? "";
      const all = things.length ? `${things.join(", ")} and ${last}` : last;
      return `${all.charAt(0).toUpperCase()}${all.slice(1)}.`;
    },
    carryOn: ANSWER,
    /** Folded away: what was never a problem. */
    fine: "Fine, or not in my home",
    again: "Go through the questions again",
  },

  /** What a step says when it is done, on Today and on its own page. */
  did: {
    label: "This is done",
    good: "Good.",
    /** Over the next step, which has taken its place. */
    next: "Good. This is next.",
    /** Instead of a step, after the last one: one question, for any of them. */
    last: "Good. Is it all right now?",
    /** The same, when they come back to it later. */
    ask: "You’ve done every step. Is it all right now?",
    yes: "Yes",
    notQuite: "Not quite",
    /** After "Not quite". The steps start again behind the rest of the list. */
    stays: "It stays on your list. Some of this is easier with someone beside you.",
  },

  /** One thing on the list, on a page of its own. */
  item: {
    /** Over the step they are on. */
    step: (at: number, of: number) => `Step ${at} of ${of}`,
    notToday: "Not today",
    /** After a tap by accident. */
    undoStep: (at: number) => `Undo step ${at}`,
    fixedNote: "Your home is safer than it was.",
    undo: "Not fixed yet",
    back: "Back to my list",

    /** The rows under it. */
    all: (steps: number) => `All ${steps} steps`,
    keep: "Keeping it safe",
    answer: "Your answer",
  },

  /** The list as a page for somebody else: a landlord, an inspector, a son. */
  send: {
    title: "Send or print this list",
    /** On a phone, where the app can't print. */
    titleSend: "Send this list",
    lede: "This is all of it. Nothing else about you is on it.",
    /** What is on the paper. `today` is the day it is sent. */
    heading: (today: DateKey) => `Safety at home, ${formatDate(today, LONG)}`,
    right: "Right now",
    since: (right: string, on: DateKey) =>
      `${right.replace(/\.$/, "")} (since ${formatDate(on, { month: "long", day: "numeric" })}).`,
    working: "Being worked on",
    /** What isn't on it, under the paper. */
    unasked: "What you haven’t looked at, or aren’t sure about, isn’t on it.",
    withWorking: "Show what I’m still working on",
    empty: "There is nothing to put on it yet. What you’ve looked at will stand here.",
    open: "Open my safety list",
    /** When most of it has no answer yet: over `answer`, which leads then. It can still be sent. */
    mostlyEmpty: "Most of it is still empty. The questions take a few minutes.",
    answer: ANSWER,
    share: "Choose who gets it",
    copy: "Copy the list",
    copied: "Copied. You can paste it into a text or an email.",
    print: "Print it",
    failed: "That didn’t open. You can copy the list instead.",
    copyFailed: "That didn’t copy. Press and hold the list to select it.",
  },

  /** Offered when `supportNeeded` gives a reason. The person can always carry on without it. */
  support: {
    title: "You don’t have to do this alone",
    body: "Someone can lift, drive, or look at it with you.",
    button: "See who can help",
  },
};
