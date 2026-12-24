/**
 * Words for the safety check (S9, X1, F15). Calm and practical. Every fact and every fix here rests
 * on a source listed by item in docs/research/safety-sources.md; change both together.
 *
 * The fixes are written for an older person who may be alone: feet on clear floor, one thing at a
 * time, nothing heavy, nothing above the shoulder.
 */
import type { SafetyAnswer, SafetyItem, SafetyState } from "@clearing/core";

interface Item {
  /** Short name, for a list. */
  name: string;
  /** Asked so that "yes" means safe. */
  question: string;
  help?: string;
  why: string;
  /**
   * First things to do, in order. Each is shown by itself, so each reads right by itself, and its
   * first sentence is the thing to do. Each can be finished: "This is done".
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
    name: "Ways out",
    question: "Are there two ways out of your home that open all the way?",
    help: "A window counts, if you could get out of it safely. “I’m not sure” is a good answer if you live upstairs or have one door.",
    why: "In a fire there can be very little time. A clear way out helps you leave, and helps firefighters reach you.",
    fixes: [
      "Open your front door. Move what stops it from opening all the way.",
      "Clear the floor in front of your front door, as wide as the door.",
      "Pick a second way out, a door or a window. Check that it opens all the way, and clear the floor in front of it.",
    ],
    keep: ["Let nothing stand in front of either way out, even for a minute."],
    call: "Your fire department has a non-emergency number. Ask if someone can look at your ways out with you. In a fire, get out first, then call 911, and don’t go back in.",
  },
  paths: {
    name: "Paths",
    question:
      "Can you walk from your bed to the bathroom and the front door without stepping over things?",
    why: "Things on the floor are easy to trip on, most of all in the dark.",
    fixes: [
      "Clear the path from your bed to the bathroom. Move things to one side, or into another room. Boxes can stay closed.",
      "Clear the path from your bed to the front door. Moving things to one side is enough.",
      "Make both paths wide enough to walk straight, without turning sideways.",
      "Pick up rugs that slide, and tuck cords along the wall.",
      "Put a night light between your bed and the bathroom.",
    ],
    call: "If a pile is tall or leans over the path, don’t move it by yourself. Ask someone to help you. If you’ve fallen lately, tell your doctor.",
  },
  heaters: {
    name: "Heaters",
    question: "Is there 3 feet of clear space around everything that gives off heat?",
    help: "Space heaters, radiators, fireplaces, wood stoves, the furnace and the water heater. 3 feet is about one big step. Medical oxygen needs 5 feet.",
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
    name: "Stove",
    question: "Does your stove work, with nothing on it or near it that could burn?",
    why: "Things on or near a stove can catch fire. A stove that works means a hot meal at home.",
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
    name: "Smoke alarms",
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
    name: "Outlets and cords",
    question: "Are your outlets and cords in good shape, with nothing piled on them?",
    help: "Good shape means not warm, not cracked, not sparking, and not under a rug.",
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
    name: "Stairs",
    question: "Are your stairs clear, with a rail you can hold and a light that works?",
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
    name: "Water and leaks",
    question: "Is your water running, with no leaks or damp patches?",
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
    name: "Bathroom",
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
    name: "Bed",
    question: "Can you lie flat in your bed, and get in and out of it easily?",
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
    name: "Your place to live",
    question: "Is your housing secure, with no warnings from a landlord, the city or an inspector?",
    why: "A letter with a date on it is easier to deal with early, and there is often help.",
    fixes: [
      "Find the newest letter about your home. Write its date on your calendar.",
      "If the letter is from a court, call the court clerk. Ask how long you have to answer, and if there is a court date.",
      "If the letter is from your landlord or the city, answer it. A short note that says you want to work this out is enough.",
      "Ask for more time, in writing, so you have a record. In the US, fair housing law may give you the right to ask if a health condition makes this hard. That can be true even after an eviction has started.",
      "Start with one thing the letter names. Often it is a door, a path or the stove.",
    ],
    careful: null,
    call: "Call a legal aid office as soon as you can. You may qualify for free help. A HUD housing counselor can help too, at 800-569-4287.",
    phone: { label: "Call a housing counselor", number: "800-569-4287" },
  },
};

/** The page has one name, before the first answer and after it. */
const TITLE = "Your safety list";

export const safetyWords = {
  title: TITLE,
  /** Under the title, where rooms are listed. */
  row: {
    start: "Doors, paths and alarms",
    fix: (first: string, more: number) =>
      more ? `To fix: ${first} and ${more} more` : `To fix: ${first}`,
    unsure: (things: number) =>
      things === 1 ? "One thing worth a look" : `${things} things worth a look`,
    /** Some questions haven't been asked. They don't have to be, so this doesn't count them. */
    soFar: "Nothing to fix so far",
    fine: "Nothing to fix right now",
  },
  intro: {
    title: TITLE,
    body: "Eleven short questions. If something needs fixing, you’ll get first steps and who to call. The phone numbers are for the US.",
    privacy: "Your answers stay on this device unless you back them up.",
    skip: "Skip any question, or stop whenever you like.",
    button: "Start",
  },
  items,
  /** "na" is offered only where an item has a `none` label, and that label is the answer. */
  answers: {
    ok: "Yes",
    problem: "Not right now",
    unsure: "I’m not sure",
  } satisfies Record<Exclude<SafetyAnswer, "na">, string>,
  whyTitle: "Why it matters",
  callTitle: "When to call someone",
  /** On the button, while there is no answer. */
  needs: "Pick the one that fits, or skip it.",
  finish: "See my list",
  /** After one question asked on its own. */
  done: "Done",

  careful: {
    /** The one line under a step. */
    first: "Keep your feet on clear floor. Never climb or lean on a pile.",
    /** Folded away under it, with the rest and with `found`. */
    title: "Before you move anything",
    stop: "If you feel faint or your chest hurts, stop and call 911, or your local emergency number.",
    items: [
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
    summary(problems: number, open: number): string {
      if (problems === 1) return "One thing to fix.";
      if (problems > 1) return "The first one is enough for now.";
      return open ? "Nothing to fix so far." : "Nothing needs fixing right now.";
    },
    /** The button on the first problem, before its first step is done and after. */
    start: "Start",
    goOn: "Go on",
    /** Over the other problems. */
    then: "Then, when you’re ready",
    carryOn: "Go on with the questions",
    /** Folded away: what was never a problem. */
    fine: "Fine, or not in my home",
    again: "Go through the questions again",
  },

  /** One thing on the list, on a page of its own. */
  item: {
    /** Over the step they are on. */
    step: (at: number, of: number) => `Step ${at} of ${of}`,
    didIt: "This is done",
    notToday: "Not today",
    /** Over the item's own question, after the last step. */
    stepsDone: "Every step is done",
    /** Read aloud when the next step takes its place. */
    next: (at: number, of: number) => `Done. Step ${at} of ${of}.`,
    /** After a tap by accident. */
    undoStep: (at: number) => `Undo step ${at}`,
    /** After the last step, under the item's own question. "Yes" is `answers.ok`. */
    notQuite: "Not quite",
    /** After that, over all the steps. The one they pick is the step they are on again. */
    which: "Which step needs more time?",
    fixedNote: "Your home is safer than it was.",
    undo: "Not fixed yet",
    back: "Back to my list",

    /** The rows under it. */
    all: (steps: number) => `All ${steps} steps`,
    keep: "Keeping it safe",
    answer: "Your answer",
  },

  /** Offered when `supportNeeded` gives a reason. The person can always carry on without it. */
  support: {
    title: "You don’t have to fix this alone",
    body: "Some of this is easier, and safer, with someone beside you.",
    button: "See who can help",
  },
};
