/**
 * The safety steps for someone who helps, in their home or in the one they share (B21). The facts are the ones in ../safety, told to a
 * helper: what to look at, what to ask, what they can do themselves. Change both together, with
 * docs/research/safety-sources.md. Nothing they see here is written down.
 */
import type { SafetyItem } from "@clearing/core";
import { safetyWords } from "../safety";
import { either } from "./either";
import type { Written } from "./either";

const { items } = safetyWords;

export interface HomeItem {
  id: HomeItemId;
  name: string;
  look: string;
  /** What else counts, in a line of its own. */
  also?: string;
  /** Said to the person, before anything is touched. */
  ask: string;
  you: string[];
  /** Where it is about fire or a way out: what to do today, and a second way to ask. */
  no?: string;
  call: string;
}
/**
 * To a no about fire or a way out: a second way to ask, for one thing. Their own page has it when
 * they made that offer, and the page of the door and of the stove do too.
 */
export const ASK_AGAIN = {
  exits: either(
    "Everything else stays where it is. Can we clear this door, so you can get out in a fire?",
    "Everything else stays where it is. Can we clear this door, so we can both get out in a fire?",
  ),
  stove: "They stay yours. Can they go on the table for tonight?",
  alarms: either(
    "Nothing has to move. Can I press the button on one, so we know it would wake you?",
    "Nothing has to move. Can we press the button on one, so we know it would wake us?",
  ),
};

/** The bathroom goes with the water. The bed goes with the paths, and housing is in Help. */
export type HomeItemId = Exclude<SafetyItem, "bathroom" | "bed" | "housing">;

/**
 * What can hurt someone soonest comes first. Whatever is moved is moved with them, to where they
 * say: nothing here may read as leave to do it while they're out.
 */
export const HOME_ITEMS: Written<HomeItem[]> = [
  {
    id: "exits",
    name: items.exits.name,
    look: "Do two doors or windows open all the way, with clear floor in front of them?",
    ask: "Can we make sure this door opens all the way? You tell me where these go.",
    you: [
      "Move what stops the door from opening, to the place they choose.",
      "Clear the floor in front of it, as wide as the door.",
      "Then do the same for a second way out.",
    ],
    no: either(
      `Ask for one door. “${ASK_AGAIN.exits.visiting}”`,
      `Ask for one door. “${ASK_AGAIN.exits.together}”`,
    ),
    call: either(
      "If it’s too much for the two of you, call their fire department’s everyday number, not 911. Ask if someone can look at the ways out with you both.",
      "If it’s too much for the two of you, call your fire department’s everyday number, not 911. Ask if someone can look at the ways out with you both.",
    ),
  },
  {
    id: "heaters",
    name: items.heaters.name,
    look: "Is there 3 feet of clear space around everything that gives off heat? That’s about one big step.",
    also: "Look at space heaters, radiators, fireplaces, wood stoves, the furnace and the water heater. Medical oxygen needs 5 feet.",
    ask: "Can we move these back from the heater? They stay yours.",
    you: [
      "Turn a space heater off, and let it cool before you move anything near it.",
      "Look at its cord. It goes straight into the wall, never into an extension cord or power strip.",
      "Ask them to turn it off when they leave the room and when they go to sleep.",
    ],
    no: "Ask them to leave space heaters and fires off until there’s room. “It’s yours, and it stays yours. Can it stay off tonight?”",
    call: either(
      "If that leaves them cold, call 211 and ask about help with heating.",
      "If that leaves you cold, call 211 and ask about help with heating.",
    ),
  },
  {
    id: "stove",
    name: items.stove.name,
    look: "Is anything that could burn on the stove, in the oven, or within 3 feet? Does the stove work?",
    ask: "Can we move the papers off the stove? You tell me where they go.",
    you: [
      "Check that the burners are off and cool.",
      "Take what’s on the stovetop and in the oven to the place they choose.",
      "Move paper, bags, towels and curtains 3 feet back.",
    ],
    no: either(
      `Ask them not to cook on it until it’s clear. “${ASK_AGAIN.stove}”`,
      `Agree that nobody cooks on it until it’s clear. “${ASK_AGAIN.stove}”`,
    ),
    call: either(
      "If you smell gas, get everyone out right away. Don’t touch light switches or use a phone inside. Call 911 once you’re well away. If the stove is broken, call a repair person, or their landlord if they rent.",
      "If you smell gas, get everyone out right away. Don’t touch light switches or use a phone inside. Call 911 once you’re well away. If the stove is broken, call a repair person, or your landlord if you rent.",
    ),
  },
  {
    id: "alarms",
    name: items.alarms.name,
    look: either(
      "Is there a smoke alarm on every floor and near where they sleep? Does it beep when you press the test button?",
      "Is there a smoke alarm on every floor and near where each of you sleeps? Does it beep when you press the test button?",
    ),
    ask: either("Can I check your smoke alarm while I’m here?", "Can we test the smoke alarms?"),
    you: [
      "Press the test button on each one.",
      "If it doesn’t beep, change the battery and test it again. If it still doesn’t, it needs replacing.",
      "Look for the date on the back. An alarm needs replacing after 10 years.",
      "Look for a carbon monoxide alarm on every floor too.",
    ],
    call: either(
      "Some fire departments put up smoke alarms for free. Call the one in their town, on its everyday number, and ask.",
      "Some fire departments put up smoke alarms for free. Call the one in your town, on its everyday number, and ask.",
    ),
  },
  {
    id: "paths",
    name: items.paths.name,
    look: either(
      "Can they walk from the bed to the bathroom and the front door without stepping over things? Think of it in the dark.",
      "Can you both walk from the bed to the bathroom and the front door without stepping over things? Think of it in the dark.",
    ),
    ask: either(
      "I’d sleep better if you could get to the door in the dark. Can we clear that part together?",
      "I’d sleep better if we could both get to the door in the dark. Can we clear that part together?",
    ),
    you: [
      "Start with the way from the bed to the bathroom. Put what’s on the floor in a box, and leave the box where they say. Nobody has to decide about it now.",
      "Pick up rugs that slide, and tuck cords along the wall.",
      "Put a night light along the way.",
    ],
    no: "Ask for one path and nothing more. “Everything else stays where it is. Can we clear the way to the bathroom, for the dark?”",
    call: "If a pile is tall or leans over the path, don’t move it by yourself. If they’ve fallen lately, ask them to tell their doctor.",
  },
  {
    id: "stairs",
    name: items.stairs.name,
    look: "Are the stairs clear, with a rail to hold and a light that works?",
    ask: "I worry about you on the stairs. Where would you like these to live?",
    you: [
      "Clear one step at a time, starting from the bottom if you can.",
      "Carry small loads, so you can see your feet and keep one hand on the rail.",
      "Change a bulb they can’t reach from the floor.",
    ],
    call: "A loose rail, a loose step or torn carpet needs fixing. You could offer to find someone.",
  },
  {
    id: "outlets",
    name: items.outlets.name,
    look: "Is any cord or outlet warm, cracked, sparking, under a rug or under a pile?",
    ask: "Can I move these off the cord? They stay yours.",
    you: [
      "Take paper, clothes and rugs off cords and outlets.",
      "Ask them to stop using any cord that’s cracked, frayed or warm.",
      "Plug big things, like a fridge or a heater, straight into the wall.",
    ],
    call: either(
      "Have an electrician look at a warm or sparking outlet, or tell their landlord if they rent. If you see smoke or flames, get everyone out and call 911.",
      "Have an electrician look at a warm or sparking outlet, or tell your landlord if you rent. If you see smoke or flames, get everyone out and call 911.",
    ),
  },
  {
    id: "water",
    name: "Water and the bathroom",
    look: either(
      "Is the water running, with no leaks or damp? Can they use the toilet, the sink, and the tub or shower?",
      "Is the water running, with no leaks or damp? Can you both use the toilet, the sink, and the tub or shower?",
    ),
    ask: "Is anything broken that I could call someone about?",
    you: [
      "Stay away from any water that’s near outlets, cords or lights.",
      "Put a bucket under a drip, and move paper and cloth away from the wet.",
      "Clear the toilet first, and the floor around it.",
    ],
    call: either(
      "Call a plumber, or their landlord if they rent. If the toilet doesn’t work, do it today. If they can’t pay for one, call 211. If water has reached outlets or lights, call an electrician before anyone goes near it.",
      "Call a plumber, or your landlord if you rent. If the toilet doesn’t work, do it today. If you can’t pay for one, call 211. If water has reached outlets or lights, call an electrician before anyone goes near it.",
    ),
  },
];

export const homeWords = {
  title: either("Is their home safe?", "Is our home safe?"),
  lede: either(
    "One or two a visit is plenty. Start at the top.",
    "One or two a week is plenty. Start at the top.",
  ),
  /** On every page, before the steps. */
  first: safetyWords.careful.first,
  ask: "You could ask",
  you: "What you can do, with them or once they’ve said yes",
  no: "If they say no",
  call: "When to call someone",
};
