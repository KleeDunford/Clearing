/** Every line the daily features can say, said once. */
import { HABITS, lineFor, URGENT } from "@clearing/core";
import type { TodayAction } from "@clearing/core";
import { history } from "../history";
import { onramp } from "../onramp";
import { reflect } from "../reflect";
import { tools } from "../tools";
import { today } from ".";

const actions: TodayAction[] = [
  { kind: "welcome", route: "/welcome", started: false },
  { kind: "welcome", route: "/welcome", started: true },
  { kind: "lesson", route: "", dayId: "me-2", started: false },
  { kind: "lesson", route: "", dayId: "me-2", started: true },
  ...[true, false].flatMap((started): TodayAction[] => [
    { kind: "lookBack", route: "", date: "2027-01-05", started },
    { kind: "yesterday", route: "", date: "2027-01-04", started },
    { kind: "place", route: "", area: started ? "Workbench" : null, minutes: 3, open: started },
  ]),
  { kind: "place", route: "", area: "Desk", minutes: 0, open: true },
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
  { kind: "letGo", route: null, sortId: "s", way: "donate", item: null },
  { kind: "letGo", route: null, sortId: "s", way: "sell", item: "Hall shelf" },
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
const { cameIn, wentOut, felt, day, ...reflectRest } = reflect;
const whens = ["today", "yesterday"] as const;
const { summary, ...historyRest } = history;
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
  { ...day, title: whens.map(day.title) },
  actions.map((a) => action(a, { lesson: "Your why" })),
  action(
    { kind: "pattern", route: "/patterns", show: { code: "weeks", weeks: 3 } },
    { shows: "S" },
  ),
  (["cameIn", "noSpot", "hardToDecide"] as const).map((r) => suggestion(r, "Practice letting go")),
  [1, 2, 3].map((n) => visitors(["the robin", "the fox", "the owl"].slice(0, n))),
  summary({ cameIn: ["a lamp", "", "two mugs", "a coat"], wentOut: ["papers"] }),
  summary({ cameIn: [], wentOut: [] }),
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

test("a listed day names things without counting them", () => {
  expect(summary({ cameIn: ["a lamp", ""], wentOut: [] })).toBe("Came in: a lamp, something");
  expect(summary({ cameIn: ["a", "b", "c", "d"], wentOut: ["e"] })).toBe(
    "Came in: a, b, c and more. Went out: e",
  );
});

test("lists of lines can be picked by date", () => {
  expect(lineFor(today.line.done, "2027-01-05")).toEqual(expect.any(String));
  expect(lineFor(reflect.thought.prompts, "2027-01-05")).toEqual(expect.any(String));
  expect(lineFor(reflect.closing.lines.hard, "2027-01-05")).toEqual(expect.any(String));
});
