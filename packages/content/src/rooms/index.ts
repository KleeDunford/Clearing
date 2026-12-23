/**
 * Words for rooms (S9). A room is about what it lets the person do. First steps are physical, take
 * less than ten minutes, and start with the ones that make the room safer (F15).
 *
 * The safety steps follow the sources in docs/research/safety-sources.md.
 */
import type { RoomChange, RoomKind, RoomUse } from "@clearing/core";

interface Kind {
  name: string;
  /** Things a room could be for. Written to follow "I want to". */
  purposes: string[];
  steps: { text: string; safety: boolean }[];
}

const safe = (text: string) => ({ text, safety: true });
const step = (text: string) => ({ text, safety: false });

const kinds: Record<RoomKind, Kind> = {
  kitchen: {
    name: "Kitchen",
    purposes: [
      "Cook dinner at the stove",
      "Eat breakfast at the table",
      "Make tea without moving things first",
    ],
    steps: [
      safe("With the burners off and cool, take everything off the stovetop and out of the oven."),
      safe("Move paper, bags and towels 3 feet back from the stove."),
      safe("Clear the floor in front of the stove, so you can stand there steadily."),
      step("Clear one piece of counter, the size of a cutting board."),
      step("Wash what’s in the sink for ten minutes, then stop."),
      step("Check the dates on one shelf of the fridge."),
    ],
  },
  bedroom: {
    name: "Bedroom",
    purposes: [
      "Sleep in my bed, lying flat",
      "Get dressed without hunting for clothes",
      "Open the window in the morning",
    ],
    steps: [
      safe("Clear the floor beside the bed, where your feet land."),
      safe("Start a path from the bed to the door. Ten minutes, then stop."),
      safe("Move bedding and clothes 3 feet away from any heater."),
      step("Put what’s on your side of the bed in one box. You can decide about it another day."),
      step("Clear the nightstand, so it can hold a lamp, your glasses and a phone."),
    ],
  },
  bathroom: {
    name: "Bathroom",
    purposes: [
      "Shower whenever I want",
      "Reach the sink and the toilet easily",
      "Let a guest use it",
    ],
    steps: [
      safe("Clear the floor around the toilet."),
      safe("Pick up any mat that slides."),
      safe("With dry hands, unplug anything electric near the sink or tub. Move it away."),
      step("Take one bag’s worth out of the tub or shower."),
      step("Clear the edge of the sink."),
      step("Put the empty bottles from one shelf in a bag."),
    ],
  },
  living: {
    name: "Living room",
    purposes: [
      "Sit on the couch with someone",
      "Have my family over",
      "Watch a movie with my feet up",
    ],
    steps: [
      safe("Start a path from the door to your chair. Ten minutes, then stop."),
      safe("Move anything within 3 feet of a heater or fireplace."),
      safe("Tuck loose cords along the wall, out of the way of your feet."),
      step("Clear one seat, so someone could sit down."),
      step("Clear the top of one small table."),
    ],
  },
  hall: {
    name: "Hall or entry",
    purposes: [
      "Walk to the front door without stepping over things",
      "Open the door to a visitor",
      "Come home and hang up my coat",
    ],
    steps: [
      safe("Open your front door. Move what stops it from opening all the way."),
      safe("Pick up what’s on the floor by the door. Ten minutes, then stop."),
      safe("If there are stairs, clear the bottom three steps."),
      step("Clear one coat hook."),
      step("Choose one spot by the door for your keys and today’s mail."),
    ],
  },
  dining: {
    name: "Dining room",
    purposes: [
      "Eat a meal at the table",
      "Have a friend over for dinner",
      "Play cards or do a puzzle",
    ],
    steps: [
      safe("Clear the way to one chair at the table."),
      safe("Take anything piled on a cord or an outlet off it."),
      step("Clear one place at the table, big enough for a plate."),
      step("Clear one chair, then sit in it."),
      step("Sort one pile of paper from the table for ten minutes, then stop."),
    ],
  },
  office: {
    name: "Office or spare room",
    purposes: [
      "Pay bills at the desk",
      "Find a paper when I need it",
      "Have a guest stay the night",
    ],
    steps: [
      safe("Take papers off cords and outlets, and away from any heater."),
      safe("Start a path from the door to the chair. Ten minutes, then stop."),
      step("Clear a space on the desk the size of a sheet of paper. Then one more."),
      step("Put unopened letters in one pile, newest on top."),
      step("Pick the junk mail out of one pile."),
    ],
  },
  garage: {
    name: "Garage or basement",
    purposes: ["Park the car inside", "Find a tool when I need it", "Use the workbench"],
    steps: [
      safe("Move paper, cloth and boxes 3 feet away from the water heater and furnace."),
      safe("Clear a path from the door to the light switch."),
      safe("Find any pile that leans. Leave it alone, and ask someone to help with it."),
      step("Put the tools from one shelf together."),
      step("Clear one corner, the size of a chair."),
    ],
  },
  outside: {
    name: "Porch or yard",
    purposes: [
      "Sit outside with a cup of coffee",
      "Walk to my door safely in the dark",
      "Grow a few plants",
    ],
    steps: [
      safe("Walk from your door to the street, and move what you could trip on."),
      safe("Clear the front steps, starting from the bottom."),
      safe("Try the outside light. If the bulb is out, ask someone to change it."),
      step("Clear one chair and the ground around it."),
      step("Put the garden tools together in one place."),
    ],
  },
  other: {
    name: "Another room",
    purposes: [
      "Walk in and use it",
      "Give a guest a place to sleep",
      "Have a place to do something I love",
    ],
    steps: [
      safe("Clear the doorway, so the door opens all the way."),
      safe("Start a path from the door to the window. Ten minutes, then stop."),
      safe("Move paper and cloth away from heaters, outlets and cords."),
      step("Clear one surface, starting at the edge nearest you."),
      step("Pick one corner and work there for ten minutes, then stop."),
    ],
  },
};

const levels: Record<RoomUse, string> = {
  1: "I can’t use it for that right now",
  2: "I can use a small part of it",
  3: "I can use it if I move things first",
  4: "I can use it most days",
  5: "It works the way I want",
};

export const roomWords = {
  title: "Rooms",
  intro: "Start with what you want to do in a room. The things in it come second.",
  kinds,
  empty: {
    title: "Which room would help most?",
    body: "Pick one room and what you’d like to do in it. One is plenty.",
    button: "Add a room",
  },
  add: "Add another room",
  card: {
    use: (use: RoomUse) => levels[use],
    /** The first open step, on the list of rooms. */
    next: (step: string) => `Next: ${step}`,
  },

  order: {
    button: "Change the order",
    help: "The arrows move a room up or down.",
    /** Read aloud. The buttons themselves are arrows. */
    up: (name: string) => `Move up: ${name}`,
    down: (name: string) => `Move down: ${name}`,
    /** Shown and read aloud after a move. */
    moved: (name: string, place: number, of: number) => `${name} is now ${place} of ${of}`,
    done: "Done",
  },

  form: {
    kind: "What kind of room is it?",
    name: {
      label: "What do you call it?",
      help: "So you can tell it from the others. You can leave it empty.",
      field: "Its name",
      placeholder: "Such as the back room",
    },
    purpose: {
      title: "What do you want it for?",
      help: "Pick one, or write your own.",
      label: "In your own words",
      placeholder: "I want to…",
      needs: "Pick one or write a few words. You can skip it too.",
    },
    steps: {
      title: "A first small step",
      help: "Each takes ten minutes or less. One or two is plenty. You can add more later.",
    },
    /** On the button, while no kind of room is picked. */
    needs: "Pick the kind of room first.",
    save: "Save this room",
    leave: {
      title: "Leave without saving?",
      body: "What you filled in isn’t saved yet.",
      confirm: "Leave",
      cancel: "Stay here",
    },
  },

  edit: {
    title: "Change this room",
    steps: "Small steps",
    removeStep: (text: string) => `Remove this step: ${text}`,
    keepStep: (text: string) => `Keep this step: ${text}`,
    save: "Save",
    /** On Save, while everything is as it was. */
    needs: "Nothing has changed yet.",
  },

  /**
   * On every page that asks which room something belongs to. The rooms they have, and a way to add
   * the one that is missing.
   */
  picker: {
    label: "Which room?",
    /** The last tile. Without any rooms yet it is the first one. */
    another: "Another room",
    first: "Add a room",
    sheet: "Which room do you want to add?",
    needs: "Pick a room first.",
    add: "Add this room",
    /** Read aloud once it is there. */
    added: (name: string) => `${name} is added.`,
  },

  room: {
    /** When a room has no purpose yet. */
    noPurpose: "Choose what it’s for",
    /** A row that shows the last answer, and asks again when it is pressed. */
    history: "How it’s working",
    use: (use: RoomUse, on: string) => `${levels[use]}. ${on}.`,
    /** On that row while there is no answer yet, and on Today. */
    rate: "Say how it is now",

    step: "Next step",
    /** Over a step that makes the room safer. */
    safety: "Safety first",
    /** Shown with the steps. The full list is `careful` in content/safety. */
    careful:
      "Keep your feet on clear floor. Leave anything heavy, or higher than your shoulder, for when someone is with you.",
    didIt: "This is done",
    stepDone: "Step done",
    stopOrGo: "Stop here or do another. Both are fine.",
    another: "Show me the next one",
    allDone: "Every step here is done",
    tryIt: "Try the room out.",
    /** After a tap by accident. */
    undo: "It isn’t done yet",
    others: "Other steps",
    done: "Steps you’ve done",
    noSteps: "No steps waiting. Add one you could do in ten minutes.",
    addStep: {
      open: "Add a step",
      label: "Your own step",
      help: "Something you can do with your hands in ten minutes.",
      button: "Add it",
      ideas: "Ideas for this room",
      /** At the end of a step that is on the room's list now, and read aloud. */
      added: "Added",
      /** Read aloud when they take one off again. */
      off: "Off the list",
      close: "Done",
    },
    /** Under the steps, about one that has come or gone. */
    isOn: (step: string) => `On the list now: “${step}”`,
    takeOff: "Take it off",
    isOff: (step: string) => `Off the list: “${step}”`,
    putBack: "Put it back",

    sorting: {
      title: "Sorting in here",
      /** A place where they started. Pressing it goes on there. */
      soFar: (minutes: number) =>
        minutes < 1
          ? "You made a start. Go again?"
          : `${minutes === 1 ? "1 minute" : `${minutes} minutes`} so far. Go again?`,
      /** When they gave the place no name. */
      noName: "A small area",
      start: "Sort a small area in here",
    },
    written: {
      title: "What you wrote",
      /** Under their words. `area` is where they were sorting. */
      from: (on: string, area: string | null) => (area ? `${on}, sorting “${area}”` : on),
      earlier: "Earlier",
    },

    missing: {
      title: "That room isn’t here",
      body: "The link may be old. Your other rooms haven’t changed.",
      button: "See my rooms",
    },
  },

  rate: {
    /** Under one room on the list, about once a week. With its name when it is read aloud. */
    ask: (name?: string) => (name ? `${name}: how is it working?` : "How is it working?"),
    question: "How well can you use this room for what it’s for?",
    levels,
    /** Read after the question. */
    about: (name: string, purpose: string) => (purpose ? `${name}: ${purpose}` : name),
    needs: "Pick the one that fits best.",
    before: "What you said before",
    note: { label: "What made the difference?", help: "Optional." },
    button: "Save",
    saved: {
      first: { title: "Saved", body: "This is where you’re starting from." },
      better: {
        title: "This room works better for you than last time",
        body: "That’s more room to live.",
      },
      same: { title: "About the same as last time", body: "Keeping a room steady takes care too." },
      harder: {
        title: "Harder to use than last time",
        body: "Rooms go up and down. One small step is enough.",
      },
    } satisfies Record<RoomChange, { title: string; body: string }>,
    clearing: "See the clearing",
    pickStep: "Pick one small step",
    done: "Done",
  },

  archive: {
    button: "Put this room away",
    title: "Put this room away?",
    body: "It leaves your list. Its steps and history are kept, and you can bring it back.",
    confirm: "Put it away",
    cancel: "Keep it here",
    list: "Rooms you’ve put away",
    /** On the room itself, when it has been put away. */
    away: "You’ve put this room away. Its steps and history are kept.",
    restore: "Bring it back",
    restoreNamed: (name: string) => `Bring back ${name}`,
  },
};
