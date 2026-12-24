/** Every line the daily features can say, said once. */
import { blankDay, HABITS, SAFETY_ITEMS } from "@clearing/core";
import type { DayNote, Feeling, TodayAction } from "@clearing/core";
import { history, onItsLine } from "../history";
import { onramp } from "../onramp";
import { reflect } from "../reflect";
import { safetyWords } from "../safety";
import { tools } from "../tools";
import { today } from ".";

const actions: TodayAction[] = [
  { kind: "welcome", route: "/welcome", started: false },
  { kind: "welcome", route: "/welcome", started: true },
  { kind: "lesson", route: "", dayId: "me-2", started: false, reason: { kind: "next" } },
  { kind: "lesson", route: "", dayId: "me-2", started: true, reason: { kind: "started" } },
  ...[true, false].flatMap((started): TodayAction[] => [
    { kind: "lookBack", route: "", date: "2027-01-05", started },
    { kind: "yesterday", route: "", date: "2027-01-04", started },
    {
      kind: "place",
      route: "",
      sortId: started ? null : "s",
      area: started ? "Workbench" : null,
      room: null,
      minutes: 3,
      running: started,
    },
  ]),
  {
    kind: "place",
    route: "",
    sortId: null,
    area: null,
    room: "Den",
    minutes: 0,
    running: false,
  },
  ...SAFETY_ITEMS.flatMap((item) =>
    (["problem", "unsure"] as const).map((state): TodayAction => ({
      kind: "safety",
      route: "",
      item,
      state,
    })),
  ),
  { kind: "endedUp", route: null, pauseId: "p", item: "table saw" },
  { kind: "endedUp", route: null, pauseId: "p", item: null },
  { kind: "roomStep", route: "", room: "Den", step: "Clear one chair" },
  { kind: "roomStep", route: "", room: null, step: null },
  { kind: "roomStep", route: "/room/r", room: "Den", step: null, toPick: true },
  { kind: "roomStep", route: "/rooms", room: null, step: null, toPick: true },
  { kind: "waiting", route: null, id: "w", item: null },
  { kind: "waiting", route: null, id: "w", item: null, place: "curbside", noSpot: true },
  { kind: "waiting", route: null, id: "w", item: "Blue lamp", mayBeGone: true },
  { kind: "waiting", route: null, id: "w", item: "Blue lamp", noSpot: true },
  { kind: "waiting", route: null, id: "w", item: "Blue lamp", note: "Not on the card", price: 60 },
  { kind: "waiting", route: null, id: "w", item: "Blue lamp", cantPay: true, noSpot: true },
  { kind: "maybe", route: "", id: "b", item: null },
  { kind: "maybe", route: "", id: "b", item: "Hall closet" },
  { kind: "questions", route: "", which: "setup" },
  ...(["sort", "maybeBox"] as const).flatMap((from): TodayAction[] => [
    { kind: "letGo", route: null, from, id: "s", way: "donate", what: null, item: null },
    { kind: "letGo", route: null, from, id: "s", way: "sell", what: null, item: "Hall shelf" },
    {
      kind: "letGo",
      route: null,
      from,
      id: "s",
      way: "putOut",
      what: "A chair",
      item: "Hall shelf",
    },
  ]),
  ...(["donate", "return", null] as const).map((way): TodayAction => {
    const plan = { way, when: "2027-01-05", done: false };
    return {
      kind: "goingOut",
      route: null,
      it: { from: "sort", id: "s", what: way ? "jars and lids" : "", name: "", plan },
    };
  }),
  { kind: "visit", route: "/safety/send", from: "landlord", about: "10 in the morning" },
  { kind: "visit", route: "/safety/send", from: "court", about: "" },
  { kind: "letterBack", route: "/safety/letter?edit=new", from: "landlord" },
  { kind: "letterBack", route: "/safety/letter?edit=new", from: "court" },
  { kind: "letterWent", route: null, from: "landlord", day: "2027-01-05" },
  { kind: "letterWent", route: null, from: "court", day: "2027-01-05" },
  { kind: "quietLetter", route: "/safety/letter", say: "today", day: "2027-01-05" },
  { kind: "quietLetter", route: "/safety/letter", say: "went", day: "2027-01-05" },
  { kind: "quietLetter", route: "/safety/letter?edit=new", say: "back", day: "2027-01-05" },
  {
    kind: "pattern",
    route: "/patterns",
    show: [{ code: "weekday", weekday: 6, isToday: true, counts: [] }],
  },
  {
    kind: "lookBack",
    route: "",
    date: "2027-01-05",
    soFar: { did: [], next: null },
  },
  { kind: "checkIn", route: "/check-in" },
  { kind: "backup", route: "/settings/backup" },
  { kind: "rest", route: null, until: "evening" },
  { kind: "rest", route: null, until: "nothing" },
  { kind: "rest", route: null, until: "tomorrow" },
];

/** Every string in a value, calling small functions with likely arguments. */
function words(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") return value.length ? words(value(2, 5, 7)) : words(value());
  if (value && typeof value === "object") return Object.values(value).flatMap(words);
  return [];
}

const { roadmap, about, tryResult: tried, ...onrampRest } = onramp;
const { why, ...roadmapRest } = roadmap;
const { same, unsure, ...tryResult } = tried;
const { action, suggestion, visitors, still, safety, soFar, maybe, ...todayRest } = today;
const { brief, family, cameIn, wentOut, felt, day, thought, closing, ...reflectRest } = reflect;
const whens = ["today", "yesterday"] as const;
const evenings = ([1, 2, null, 4] as const).map((dayRating) => ({
  ...blankDay("2027-01-05"),
  ...{ dayRating, feelings: Object.keys(felt.feelings) as Feeling[] },
}));
const { sorted, started, leftThere, note, day: page, ...historyRest } = history;
const on = { on: "2027-01-05", at: 1, key: "" };
const notes: DayNote[] = [
  { ...on, kind: "memory", item: "Mom’s pan" },
  { ...on, kind: "waited", item: "" },
  { ...on, kind: "waited", item: "Bandsaw" },
  { ...on, kind: "trip" },
  { ...on, kind: "box", id: "b", label: "Hall box" },
  { ...on, kind: "boxMade", id: "b", label: "" },
  { ...on, kind: "decided", id: "s", item: "Red coat" },
  { ...on, kind: "decided", id: "s", item: "" },
  { ...on, kind: "checkIn" },
  { ...on, kind: "roomBetter", roomId: "k", use: 3 },
  { ...on, kind: "roomRated", roomId: "k" },
  { ...on, kind: "roomStep", roomId: "k", step: "Clear the table. One corner is enough." },
  ...safetyWords.items.exits.fixes.map((step): DayNote => ({
    ...on,
    kind: "step",
    item: "exits",
    step,
  })),
  { ...on, kind: "right", item: "stove" },
  { ...on, kind: "letterCame", from: "court" },
  { ...on, kind: "letterStep", from: "court", step: "clerk" },
  { ...on, kind: "letterStep", from: "court", step: "someone" },
  { ...on, kind: "visit", from: "court" },
  { ...on, kind: "visit", from: "city" },
  { ...on, kind: "letterSettled", from: "city", passed: true },
];
const all = [
  onrampRest,
  [tryResult, same.title, unsure.title],
  about,
  roadmapRest,
  why({ habit: "reflect", reason: "next" }),
  HABITS.map((habit) => why({ habit, reason: "next" }, true)),
  why({ habit: "sort", reason: "deciding" }, true),
  todayRest,
  soFar.title,
  { ...maybe, moved: maybe.moved("2027-01-09", "2027-01-05") },
  (
    [
      { kind: "step", item: "stove", step: "Move the towels. They burn." },
      { kind: "right", item: "stove" },
      { kind: "letter", from: "city", step: "call" },
      { kind: "sort", id: "s", area: null },
      { kind: "sort", id: "s", area: "Hall shelf" },
      { kind: "room", step: "Clear one seat, so someone could sit down." },
      { kind: "room", step: null },
    ] as const
  ).map(soFar.did),
  { ...safety, said: [safety.said.did("Move the rug. It slides."), safety.said.did(null)] },
  reflectRest,
  historyRest,
  tools,
  {
    ...{ ...brief, title: whens.map(brief.title), more: whens.map(brief.more) },
    visit: (["court", "city"] as const).map((from) => brief.visit(from, "2027-01-05")),
  },
  { ...family, title: whens.map(family.title) },
  {
    ...cameIn,
    title: whens.map(cameIn.title),
    quiet: whens.map(cameIn.quiet),
    arrived: whens.flatMap((w) => [cameIn.arrived.add("Jacket", w), cameIn.arrived.came(w)]),
  },
  { ...wentOut, title: whens.map(wentOut.title) },
  { ...felt, title: whens.map(felt.title) },
  { ...day, title: whens.map(day.title), note: whens.map(day.note) },
  { ...thought, questions: evenings.map(thought.questions) },
  { ...closing, title: closing.title("Tuesday, January 5"), lines: evenings.map(closing.lines) },
  // What is answered in place has no button, and a day without a look-back nothing more to say.
  actions.map((a) =>
    Object.values(action(a, { lesson: "Your why", on: "2027-01-05" })).filter(
      (words) => words !== "",
    ),
  ),
  actions.map((a) => action(a, { step: { text: "Move the rug.", at: 2, of: 5 } }).title),
  (["cameIn", "noSpot", "hardToDecide", "again"] as const).map((r) =>
    suggestion(r, "Practice letting go"),
  ),
  [1, 2, 3].map((n) => visitors(["the robin", "the fox", "the owl"].slice(0, n))),
  [leftThere([], 1), leftThere([], 2), leftThere(["Blue lamp"], 1)],
  notes.flatMap((n) => [note(n, "Kitchen"), note(n)]),
  [0, 1, 10, 25].flatMap((n) => [sorted(n, ""), sorted(n, "the yarn basket")]),
  [started(""), started("the yarn basket")],
  { ...page, felt: page.felt(["Tired", "Proud"]) },
].flatMap(words);

test("every line says something, whatever goes into it", () => {
  expect(all.length).toBeGreaterThan(300);
  expect(all.filter((w) => !w.trim() || /undefined|null|NaN|\[object/.test(w))).toEqual([]);
});

test("a step that is done says what comes next in a few words, and after midnight it is still that day", () => {
  expect(safety.said.did("Clear the path. Boxes can stay closed.")).toBe(
    "Good. Next, when you like: clear the path.",
  );
  expect(still("2027-01-07")).toBe("Still Thursday night");
});

test("sentences are short enough to read when tired", () => {
  const long = all
    .flatMap((w) => w.split(/(?<=[.?])\s+/))
    .filter((sentence) => sentence.split(/\s+/).length > 20);
  expect(long).toEqual([]);
});

test("a thing on its line starts with a capital, unless its name has one further on", () => {
  expect(["a lamp", "Mom’s pan", "iPad", "éclair tin", ""].map(onItsLine)).toEqual([
    ...["A lamp", "Mom’s pan", "iPad", "Éclair tin", ""],
  ]);
});

test("a thing whose day it is says what stood in the way, and nothing of its own beside a note", () => {
  const lamp = { kind: "waiting", route: null, id: "w", item: "Blue lamp" } as const;
  const about = (said: object) => action({ ...lamp, ...said }).detail;
  expect(about({ price: 180, cantPay: true, noSpot: true })).toBe(
    "It was $180. You said you’d have to borrow to pay for it, and there’s no empty spot for it yet.",
  );
  expect(about({ cantPay: true })).toBe("You said you’d have to borrow to pay for it.");
  expect(about({ noSpot: true })).toBe("You said there’s no empty spot for it yet.");
  expect([about({ note: "Not on the card" }), about({})]).toEqual(["", "You gave it time."]);
});

test("what they left is said by its name, when it has one", () => {
  expect(leftThere(["Blue lamp"], 0)).toBe("You left “Blue lamp” there.");
  expect(leftThere(["Blue lamp", "a mug"], 0)).toBe("You left “Blue lamp” and “a mug” there.");
  expect(leftThere(["Blue lamp"], 2)).toBe("You left “Blue lamp” and something else there.");
  expect(leftThere([], 1)).toBe("You wanted something, and left it there.");
});

test("what else there was on a day is a line each, by its name", () => {
  expect(notes.map((n) => note(n, "Kitchen"))).toEqual([
    "You wrote down a memory: “Mom’s pan”",
    "You decided to wait.",
    "You decided to wait with “Bandsaw”.",
    "You went on a practice trip.",
    "You looked into a Maybe box: “Hall box”",
    "You made a Maybe box",
    "You decided about “Red coat”.",
    "You decided about one thing.",
    "You did your monthly check.",
    "“Kitchen” works better than before.",
    "You said how “Kitchen” is working.",
    "A step for “Kitchen”: “Clear the table.”",
    "A step for your safety: “Open your front door.”",
    "A step for your safety: “Clear the floor in front of your front door, as wide as the door.”",
    "A step for your safety: “Pick a second way out, a door or a window.”",
    "You put this right: the stove.",
    "You started on the letter about your home.",
    "For the letter: “Call the court clerk.”",
    "For the letter: “Ask someone to go with you.”",
    "It was the day of your court date.",
    "It was the day of the inspection.",
    "The inspection passed.",
  ]);
});

test("quiet days in a row share a line", () => {
  expect(history.quietDays(16, 17)).toEqual({ dates: "16 and 17", said: "two quiet days" });
  expect(history.quietDays(1, 14)).toEqual({ dates: "1 to 14", said: "14 quiet days" });
});

test("a sort says how long it was, and what it was of when they named it", () => {
  expect(sorted(10, "the yarn basket")).toBe("You sorted for ten minutes: “the yarn basket”");
  expect(sorted(1, "")).toBe("You sorted for a minute");
  expect(sorted(0, "a shelf")).toBe("You sorted: “a shelf”");
  // Stopped before anything was put anywhere.
  expect([started("the chair"), started("")]).toEqual([
    "You started on “the chair”.",
    "You started on a small area.",
  ]);
});

test("feelings read as a sentence", () => {
  expect(page.felt(["Calm"])).toBe("You felt calm.");
  expect(page.felt(["Tired", "Proud", "Sad"])).toBe("You felt tired, proud and sad.");
});

test("one thing has one name, in the words of Today, the welcome and the five habits", () => {
  const old =
    /roadmap|small area to sort|I want to sort|Keep going|Go on\b|You decided|no score|the practice\b|the habit\b/i;
  const mine = [todayRest, onrampRest, roadmapRest, tried, about].flatMap(words);
  expect(mine.filter((line) => old.test(line))).toEqual([]);
  // "You decide" stands once.
  expect(mine.filter((line) => /you decide/i.test(line))).toEqual(["You decide, always"]);
});
