import type { Lesson } from "../course";
import { applyChanges, emptyData, keepDraft, patchMain, put } from "../data";
import { finishOnramp, keepOnramp, newOnramp } from "../roadmap";
import { addRoom, rateRoom } from "../rooms";
import type {
  Change,
  Collections,
  Data,
  HabitKey,
  MaybeBox,
  PauseRecord,
  Reflection,
  SortSession,
} from "../types";
import {
  answerLetGo,
  isEvening,
  lineFor,
  roomToAskAbout,
  todayPlan,
  undoLetGo,
  withAskedOn,
} from ".";

const at = (iso: string) => new Date(iso).getTime();
const stamps = { createdAt: 1, updatedAt: 1 };

const days: Lesson[] = [1, 2, 3].map((number) => ({
  id: `me-${number}`,
  audience: "me",
  number,
  habit: null,
  cards: [],
}));

const with_ = (d: Data, ...changes: Change[]) => applyChanges(d, changes);
const onramped = (
  iso: string,
  roadmap: HabitKey[] = ["sort", "pause", "place", "safe", "reflect"],
) =>
  with_(
    emptyData(),
    patchMain(emptyData(), "profile", { roadmap, onrampDoneAt: at(iso) }, at(iso)),
  );
const doneDay = (id: string, iso: string) =>
  put("course", { id, ...stamps, completedAt: at(iso) } as Collections["course"]);
const lookBack = (id: string) => put("reflections", { id, ...stamps } as Reflection);
const waiting = (id: string, waitUntil: string) =>
  put("pauses", {
    id,
    ...stamps,
    journalDate: "2027-01-01",
    item: "Blue lamp",
    outcome: "waiting",
    waitUntil,
    waitResult: null,
  } as PauseRecord);
const kinds = (d: Data, iso: string) => {
  const p = todayPlan(d, at(iso), days);
  return [p.mood, p.primary.kind, ...p.more.map((a) => a.kind)];
};

const checkIn = (journalDate: string) =>
  put("checkIns", { id: journalDate, ...stamps, journalDate } as Collections["checkIns"]);

/** A week in: the lessons are done, the first check too, and nothing is due. */
const settled = () =>
  with_(
    onramped("2027-01-01T10:00:00"),
    doneDay("me-1", "2027-01-01T10:30:00"),
    doneDay("me-2", "2027-01-02T10:00:00"),
    doneDay("me-3", "2027-01-03T10:00:00"),
    lookBack("2027-01-06"),
    lookBack("2027-01-07"),
    checkIn("2027-01-07"),
  );

test("before the first run there is one thing to do", () => {
  expect(kinds(emptyData(), "2027-01-05T10:00:00")).toEqual(["first", "welcome"]);
  const kept = with_(emptyData(), ...keepOnramp(emptyData(), newOnramp(), 1));
  expect(todayPlan(kept, at("2027-01-05T10:00:00"), days).primary).toMatchObject({ started: true });
});

test("a supporter who switches to their own use gets the first run, then a first day", () => {
  const supporter = with_(
    emptyData(),
    patchMain(
      emptyData(),
      "profile",
      { audience: "supporter", onrampDoneAt: at("2027-01-01T10:00:00") },
      1,
    ),
    doneDay("supporter-1", "2027-01-01T11:00:00"),
  );
  let d = with_(supporter, patchMain(supporter, "profile", { audience: "me" }, 2));
  expect(kinds(d, "2027-01-09T10:00:00")).toEqual(["first", "welcome"]);
  const now = at("2027-01-09T10:00:00");
  d = with_(d, ...finishOnramp(d, { ...newOnramp(), audience: "me" }, now));
  expect(kinds(d, "2027-01-09T10:05:00")).toEqual(["first", "lesson"]);
});

test("the first day is the lesson, then the look-back, then rest, and nothing else", () => {
  let d = with_(onramped("2027-01-05T10:00:00"), waiting("p", "2027-01-06"));
  expect(kinds(d, "2027-01-05T10:05:00")).toEqual(["first", "lesson"]);
  expect(todayPlan(d, at("2027-01-05T10:05:00"), days).helpNow).toHaveLength(3);
  d = with_(d, doneDay("me-1", "2027-01-05T10:10:00"));
  expect(kinds(d, "2027-01-05T10:15:00")).toEqual(["first", "lookBack"]);
  d = with_(d, lookBack("2027-01-05"));
  expect(kinds(d, "2027-01-05T20:00:00")).toEqual(["done", "rest"]);
});

test("someone who left after the first run still starts with the first lesson", () => {
  expect(kinds(onramped("2027-01-01T10:00:00"), "2027-01-09T20:00:00")).toEqual([
    "first",
    "lesson",
  ]);
});

test("before the first lesson, what they put off is mentioned on its day, and nothing else is", () => {
  let d = with_(onramped("2027-01-01T10:00:00"), waiting("p", "2027-01-03"));
  expect(kinds(d, "2027-01-02T10:00:00")).toEqual(["first", "lesson"]);
  expect(kinds(d, "2027-01-03T10:00:00")).toEqual(["first", "lesson", "waiting"]);
  // However long it has waited, the lesson stays the one thing to do.
  expect(kinds(d, "2027-01-20T20:00:00")).toEqual(["first", "lesson", "waiting"]);
  d = with_(d, doneDay("me-1", "2027-01-20T10:00:00"), lookBack("2027-01-20"));
  expect(kinds(d, "2027-01-20T20:00:00")).toEqual(["done", "rest"]);
});

test("in the day: what is due, then the lesson, then a small step", () => {
  const d = with_(
    onramped("2027-01-01T10:00:00"),
    doneDay("me-1", "2027-01-01T10:30:00"),
    lookBack("2027-01-01"),
    lookBack("2027-01-02"),
    waiting("p", "2027-01-03"),
  );
  expect(kinds(d, "2027-01-03T09:00:00")).toEqual(["day", "waiting", "lesson", "step", "lookBack"]);
  expect(kinds(d, "2027-01-03T19:00:00")).toEqual(["evening", "lookBack", "waiting", "lesson"]);
});

test("the evening ends in rest, with nothing left on the list", () => {
  const d = with_(settled(), lookBack("2027-01-08"), waiting("p", "2027-01-08"));
  expect(kinds(d, "2027-01-08T19:00:00")).toEqual(["done", "rest"]);
  // Written early: the day is done, and what is due can still be reached.
  expect(kinds(d, "2027-01-08T15:00:00")).toEqual(["done", "rest", "waiting", "step"]);
});

test("something left undecided stops leading after a day, and is never pressed", () => {
  const d = with_(settled(), waiting("p", "2027-01-08"));
  expect(kinds(d, "2027-01-08T09:00:00")).toEqual(["day", "waiting", "step", "lookBack"]);
  const later = with_(d, lookBack("2027-01-11"));
  expect(kinds(later, "2027-01-12T09:00:00")).toEqual(["day", "step", "waiting", "lookBack"]);
});

test("a small step has a day off after practice, and then there is nothing until evening", () => {
  const sort = put("sorts", {
    id: "s",
    ...stamps,
    journalDate: "2027-01-07",
    letGoPlan: null,
  } as SortSession);
  expect(kinds(settled(), "2027-01-08T09:00:00")).toEqual(["day", "step", "lookBack"]);
  const d = with_(settled(), sort);
  expect(kinds(d, "2027-01-08T09:00:00")).toEqual(["quiet", "rest", "lookBack"]);
  expect(todayPlan(d, at("2027-01-08T09:00:00"), days).primary).toMatchObject({ until: "evening" });
});

test("the check comes after four weeks, then every four weeks", () => {
  const { checkIns: _none, ...rest } = settled();
  const unchecked = { ...rest, checkIns: {} };
  expect(kinds(unchecked, "2027-01-28T09:00:00")).not.toContain("checkIn");
  expect(kinds(unchecked, "2027-01-29T09:00:00")).toContain("checkIn");
  expect(kinds(settled(), "2027-02-03T09:00:00")).not.toContain("checkIn");
  expect(kinds(settled(), "2027-02-04T09:00:00")).toContain("checkIn");
});

test("yesterday is offered after a day of use, never after a gap", () => {
  const d = with_(settled(), lookBack("2027-01-08"));
  expect(kinds(d, "2027-01-10T09:00:00")).toContain("yesterday");
  expect(kinds(d, "2027-01-10T20:00:00")).toContain("yesterday");
  expect(kinds(d, "2027-01-20T09:00:00")).toEqual(["again", "step", "lookBack"]);
});

test("words left in yesterday's look-back lead the day, and are never out of sight before it closes", () => {
  const half = (date: string) => keepDraft(emptyData(), "lookBack", { [date]: {} }, 1);
  const d = with_(settled(), ...half("2027-01-08"));
  const plan = (x: Data, when: string) => todayPlan(x, at(when), days);
  expect(plan(d, "2027-01-09T09:00:00").primary).toMatchObject({
    kind: "yesterday",
    date: "2027-01-08",
    started: true,
  });
  expect(plan(d, "2027-01-09T20:00:00").primary).toMatchObject({
    kind: "lookBack",
    started: false,
  });
  expect(kinds(d, "2027-01-09T20:00:00")).toEqual(["evening", "lookBack", "yesterday"]);
  expect(kinds(with_(d, lookBack("2027-01-09")), "2027-01-09T21:00:00")).toContain("yesterday");
  expect(kinds(d, "2027-01-10T09:00:00")).not.toContain("yesterday");
  expect(plan(d, "2027-01-08T21:00:00").primary).toMatchObject({ kind: "lookBack", started: true });
});

test("discreet mode keeps names off the first screen", () => {
  const d = with_(
    settled(),
    waiting("p", "2027-01-08"),
    put("maybeBoxes", {
      id: "b",
      ...stamps,
      label: "Hall closet",
      revisitOn: "2027-01-08",
      outcome: null,
    } as MaybeBox),
  );
  const text = (x: Data) => JSON.stringify(todayPlan(x, at("2027-01-08T09:00:00"), days));
  expect(text(d)).toContain("Blue lamp");
  const quiet = with_(d, patchMain(d, "settings", { discreet: true }, 2));
  expect(text(quiet)).not.toMatch(/lamp|closet/i);
});

test("a let-go pile is asked about on its day, and not once it has left", () => {
  const pile = (done: boolean) =>
    put("sorts", {
      id: "s",
      ...stamps,
      journalDate: "2027-01-06",
      area: "Hall shelf",
      letGoPlan: { way: "donate", when: "2027-01-08", done },
    } as SortSession);
  expect(kinds(with_(settled(), pile(false)), "2027-01-07T09:00:00")).not.toContain("letGo");
  const due = todayPlan(with_(settled(), pile(false)), at("2027-01-08T09:00:00"), days);
  expect(due.primary).toMatchObject({ kind: "letGo", sortId: "s", item: "Hall shelf" });
  expect(kinds(with_(settled(), pile(true)), "2027-01-08T09:00:00")).not.toContain("letGo");

  // It has left, ask tomorrow, or keep it after all: each answer ends the question for today.
  const d = with_(settled(), pile(false));
  const after = (answer: Parameters<typeof answerLetGo>[2]) =>
    with_(d, ...answerLetGo(d, "s", answer, at("2027-01-08T09:00:00")));
  for (const answer of ["left", "tomorrow", "kept"] as const)
    expect(kinds(after(answer), "2027-01-08T09:05:00")).not.toContain("letGo");
  expect(kinds(after("tomorrow"), "2027-01-09T09:00:00")).toContain("letGo");
  expect(after("kept").sorts.s!.letGoPlan).toBeNull();
  expect(answerLetGo(d, "gone", "left", 1)).toEqual([]);

  // Taken back: the question returns, and what was written about the sort since then stays.
  const plan = d.sorts.s!.letGoPlan;
  const edited = with_(after("kept"), put("sorts", { ...after("kept").sorts.s!, hardest: "Dad" }));
  const undone = with_(edited, ...undoLetGo(edited, "s", plan, 9)).sorts.s!;
  expect(undone).toMatchObject({ letGoPlan: plan, hardest: "Dad", updatedAt: 9 });
  expect(undoLetGo(d, "gone", plan, 1)).toEqual([]);
});

test("the small step follows the habit in focus, and settled habits are left alone", () => {
  const step = (d: Data) =>
    todayPlan(d, at("2027-01-07T09:00:00"), days).more.find((a) => a.kind === "step") ??
    todayPlan(d, at("2027-01-07T09:00:00"), days).primary;
  const d = with_(settled(), patchMain(settled(), "profile", { settled: ["sort"] }, 2));
  expect(step(d)).toMatchObject({ kind: "step", habit: "pause", route: "/pause" });
});

test("a room is asked about once a week, and not in the week after another question", () => {
  const room = { id: "r", name: "Kitchen", kind: "kitchen", purpose: "" } as const;
  const start = with_(emptyData(), ...addRoom(emptyData(), room, at("2027-01-01T10:00:00")));
  const asks = (d: Data, day: string) => roomToAskAbout(d, day)?.id ?? null;
  expect(["2027-01-07", "2027-01-08", "2027-01-10"].map((day) => asks(start, day))).toEqual([
    null,
    "r",
    "r",
  ]);
  // Rated: a week until the next time.
  const rated = with_(start, ...rateRoom(start, "r", 3, "", at("2027-01-08T10:00:00")));
  expect([asks(rated, "2027-01-08"), asks(rated, "2027-01-15")]).toEqual([null, "r"]);
  // "Not now", or an answer to anything else. The other question's own change is kept.
  const less = [patchMain(start, "settings", { shortLookBack: true }, 2)];
  const answered = with_(start, ...withAskedOn(start, less, at("2027-01-09T01:00:00")));
  expect(answered.settings["main"]).toMatchObject({ shortLookBack: true, askedOn: "2027-01-08" });
  expect([asks(answered, "2027-01-14"), asks(answered, "2027-01-15")]).toEqual([null, "r"]);
});

test("evening starts at six, or at an earlier afternoon reminder, and lasts until 4 am", () => {
  const d = settled();
  expect(isEvening(d, at("2027-01-08T17:59:00"))).toBe(false);
  expect(isEvening(d, at("2027-01-08T18:00:00"))).toBe(true);
  expect(isEvening(d, at("2027-01-09T03:59:00"))).toBe(true);
  expect(isEvening(d, at("2027-01-09T04:00:00"))).toBe(false);
  const reminded = with_(
    d,
    patchMain(d, "settings", { reminder: { on: true, time: "16:30", weekdays: [] } }, 2),
  );
  expect(isEvening(reminded, at("2027-01-08T16:30:00"))).toBe(true);
});

test("a supporter sees their lesson or rest, and not the practice tools", () => {
  const d = with_(
    emptyData(),
    patchMain(
      emptyData(),
      "profile",
      { audience: "supporter", onrampDoneAt: at("2027-01-01T10:00:00") },
      1,
    ),
  );
  const course: Lesson[] = [{ ...days[0]!, id: "supporter-1", audience: "supporter" }];
  const plan = todayPlan(d, at("2027-01-05T20:00:00"), course);
  expect(plan.primary).toMatchObject({ kind: "lesson", route: "/course/supporter-1" });
  expect(plan.helpNow).toEqual([]);
  expect(todayPlan(d, at("2027-01-05T20:00:00"), []).primary.kind).toBe("rest");
});

test("lines change from one day to the next", () => {
  const lines = ["a", "b", "c"] as const;
  const got = ["2027-01-31", "2027-02-01", "2027-02-02"].map((d) => lineFor(lines, d));
  expect(new Set(got).size).toBe(3);
});
