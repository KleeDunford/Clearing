/** Every line the daily features can say, said once. */
import { HABITS, lineFor, URGENT } from "@clearing/core";
import type { TodayAction } from "@clearing/core";
import { history, onItsLine } from "../history";
import { onramp } from "../onramp";
import { reflect } from "../reflect";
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
      open: started,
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
    open: true,
  },
  ...URGENT.map((item): TodayAction => ({ kind: "safety", route: "", item })),
  { kind: "endedUp", route: null, pauseId: "p", item: "table saw" },
  { kind: "endedUp", route: null, pauseId: "p", item: null },
  { kind: "roomStep", route: "", roomId: "r", room: "Den", step: "Clear one chair" },
  { kind: "roomStep", route: "", roomId: "r", room: null, step: null },
  { kind: "waiting", route: "", count: 1, item: null },
  { kind: "waiting", route: "", count: 1, item: "Blue lamp" },
  { kind: "waiting", route: "", count: 2, item: null },
  { kind: "maybe", route: "", count: 1, item: null },
  { kind: "maybe", route: "", count: 1, item: "Hall closet" },
  { kind: "maybe", route: "", count: 3, item: null },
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
  { kind: "checkIn", route: "/check-in" },
  { kind: "rest", route: null, until: "evening" },
  { kind: "rest", route: null, until: "tomorrow" },
];

/** Every string in a value, calling small functions with likely arguments. */
function words(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") return value.length ? words(value(2, 5, 7)) : words(value());
  if (value && typeof value === "object") return Object.values(value).flatMap(words);
  return [];
}

const { roadmap, about, ...onrampRest } = onramp;
const { lede: _none, ...forSupporter } = about.supporter;
const { why, ...roadmapRest } = roadmap;
const { action, suggestion, visitors, ...todayRest } = today;
const { cameIn, wentOut, felt, day, nav, thought, closing, ...reflectRest } = reflect;
const whens = ["today", "yesterday"] as const;
const kinds = ["hard", "cameIn", "practice", "quiet", "usual"] as const;
const { sorted, leftThere, day: page, ...historyRest } = history;
const all = [
  onrampRest,
  { ...about, supporter: forSupporter },
  roadmapRest,
  why({ habit: "reflect", reason: "next" }),
  HABITS.map((habit) => why({ habit, reason: "next" }, true)),
  why({ habit: "sort", reason: "deciding" }, true),
  todayRest,
  reflectRest,
  historyRest,
  tools,
  { ...cameIn, title: whens.map(cameIn.title) },
  { ...wentOut, title: whens.map(wentOut.title) },
  { ...felt, title: whens.map(felt.title) },
  { ...day, title: whens.map(day.title), note: whens.map(day.note) },
  whens.map(nav.leave.body),
  { ...thought, questions: kinds.map(thought.questions) },
  { ...closing, lines: kinds.map(closing.lines) },
  actions.map((a) => action(a, { lesson: "Your why", about: "What it is about" })),
  action(
    {
      kind: "pattern",
      route: "/patterns",
      show: { code: "weekday", weekday: 6, isToday: true, counts: [] },
    },
    { shows: "S" },
  ),
  (["cameIn", "noSpot", "hardToDecide"] as const).map((r) => suggestion(r, "Practice letting go")),
  [1, 2, 3].map((n) => visitors(["the robin", "the fox", "the owl"].slice(0, n))),
  [leftThere([], 1), leftThere([], 2), leftThere(["Blue lamp"], 1)],
  [0, 1, 10, 25].flatMap((n) => [sorted(n, ""), sorted(n, "the yarn basket")]),
  { ...page, felt: page.felt(["Tired", "Proud"]) },
].flatMap(words);

test("every line says something, whatever goes into it", () => {
  expect(all.length).toBeGreaterThan(300);
  // The two resting states have no button.
  expect(all.filter((w) => !w.trim() || /undefined|null|NaN|\[object/.test(w))).toEqual(["", ""]);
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

test("what they left is said by its name, when it has one", () => {
  expect(leftThere(["Blue lamp"], 0)).toBe("You left “Blue lamp” there.");
  expect(leftThere(["Blue lamp", "a mug"], 0)).toBe("You left “Blue lamp” and “a mug” there.");
  expect(leftThere(["Blue lamp"], 2)).toBe("You left “Blue lamp” and something else there.");
  expect(leftThere([], 1)).toBe("You wanted something, and left it there.");
});

test("quiet days in a row share a line", () => {
  expect(history.quietDays(16, 17)).toEqual({ dates: "16 and 17", said: "two quiet days" });
  expect(history.quietDays(1, 14)).toEqual({ dates: "1 to 14", said: "14 quiet days" });
});

test("a sort says how long it was, and what it was of when they named it", () => {
  expect(sorted(10, "the yarn basket")).toBe("You sorted for ten minutes: “the yarn basket”");
  expect(sorted(1, "")).toBe("You sorted for a minute");
  expect(sorted(0, "a shelf")).toBe("You sorted: “a shelf”");
});

test("feelings read as a sentence", () => {
  expect(page.felt(["Calm"])).toBe("You felt calm.");
  expect(page.felt(["Tired", "Proud", "Sad"])).toBe("You felt tired, proud and sad.");
});

test("lists of lines can be picked by date", () => {
  expect(lineFor(today.line.done, "2027-01-05")).toEqual(expect.any(String));
});
