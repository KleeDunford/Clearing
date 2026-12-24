import type { Lesson } from "../course";
import { applyChanges, emptyData, keepDraft, patchMain, put } from "../data";
import { decidedOn } from "../pause";
import { closeLater, finishOnramp, keepOnramp, newOnramp, stopOnramp } from "../roadmap";
import { addRoom, rateRoom } from "../rooms";
import { safetyNotToday } from "../safety";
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
import { answerLeaving, leavingPlanOf, undoLeaving } from "../sort";
import type { LeavingAnswer } from "../sort";
import {
  isEvening,
  lineFor,
  reminderToOffer,
  roomToAskAbout,
  sayWhereItIs,
  todayPlan,
  unsayWhereItIs,
  withAskedOn,
} from ".";

const at = (iso: string) => new Date(iso).getTime();
/** What every record here is read for, besides what a test is about. */
const empty = { beliefs: [], answers: {} };
const stamps: { createdAt: number; updatedAt: number } = { createdAt: 1, updatedAt: 1, ...empty };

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
const lookBack = (id: string, dayRating: Reflection["dayRating"] = null) =>
  put("reflections", {
    ...{ id, ...stamps, dayRating, urgesRidden: 0, reframe: "", learned: "" },
    ...{ cameIn: [], wentOut: [], pauseIds: [], sortIds: [], feelings: [], beliefs: [] },
  });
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

const unsafe = (d: Data, ...items: ("exits" | "paths" | "bed")[]) =>
  with_(
    d,
    patchMain(d, "safety", { answers: Object.fromEntries(items.map((i) => [i, "problem"])) }, 1),
  );

/** A week in: the lessons are done, the first check too, both short sets of questions are, and nothing is due. */
const settled = () => {
  const d = with_(
    onramped("2027-01-01T10:00:00"),
    doneDay("me-1", "2027-01-01T10:30:00"),
    doneDay("me-2", "2027-01-02T10:00:00"),
    doneDay("me-3", "2027-01-03T10:00:00"),
    lookBack("2027-01-06"),
    lookBack("2027-01-07"),
    checkIn("2027-01-07"),
  );
  return with_(
    d,
    patchMain(d, "profile", { asked: { habits: "2027-01-02", home: "2027-01-03" } }, 1),
  );
};
/** A room with one step to do. */
const kitchen = put("rooms", {
  id: "k",
  ...stamps,
  name: "Kitchen",
  kind: "kitchen",
  purpose: "",
  order: 0,
  archived: false,
  steps: [{ id: "s", text: "Clear the table", safety: false, doneAt: null }],
} as Collections["rooms"]);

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

test("the first day is the lesson, then the evening's look-back, then rest, and nothing else", () => {
  let d = with_(onramped("2027-01-05T10:00:00"), waiting("p", "2027-01-06"));
  expect(kinds(d, "2027-01-05T10:05:00")).toEqual(["first", "lesson"]);
  expect(todayPlan(d, at("2027-01-05T10:05:00"), days).helpNow).toHaveLength(3);
  d = with_(d, doneDay("me-1", "2027-01-05T10:10:00"));
  expect(kinds(d, "2027-01-05T10:15:00")).toEqual(["quiet", "rest", "lookBack"]);
  expect(kinds(d, "2027-01-05T19:00:00")).toEqual(["first", "lookBack"]);
  d = with_(d, lookBack("2027-01-05"));
  expect(kinds(d, "2027-01-05T20:00:00")).toEqual(["done", "rest"]);
});

test("a way that isn't clear leads the first evening, and keeps its place until it is", () => {
  let d = unsafe(onramped("2027-01-05T18:00:00"), "bed", "paths");
  expect(todayPlan(d, at("2027-01-05T18:05:00"), days).primary).toEqual({
    kind: "safety",
    item: "paths",
    route: "/safety?item=paths",
  });
  // Not today: the lesson is next, and tomorrow it is back under what leads, evenings too.
  d = with_(d, ...safetyNotToday(d, at("2027-01-05T18:10:00")));
  expect(kinds(d, "2027-01-05T18:15:00")).toEqual(["first", "lesson"]);
  expect(kinds(d, "2027-01-06T10:00:00").slice(0, 3)).toEqual(["first", "lesson", "safety"]);
  d = unsafe(settled(), "exits");
  expect(kinds(d, "2027-01-08T19:00:00").slice(0, 3)).toEqual(["evening", "lookBack", "safety"]);
  // Nothing else to do in the day, so it leads. After the look-back it is all there is.
  expect(kinds(d, "2027-01-08T10:00:00")).toEqual(["day", "safety", "lookBack"]);
  expect(kinds(with_(d, lookBack("2027-01-08")), "2027-01-08T20:00:00")).toEqual([
    "done",
    "rest",
    "safety",
  ]);
  // Not everything on the list is urgent.
  expect(kinds(unsafe(settled(), "bed"), "2027-01-08T10:00:00")).not.toContain("safety");
});

test("someone who left after the first run still starts with the first lesson", () => {
  // In the evening they can write about the day without it, too.
  expect(kinds(onramped("2027-01-01T10:00:00"), "2027-01-09T20:00:00").slice(0, 3)).toEqual([
    "first",
    "lesson",
    "lookBack",
  ]);
});

test("a welcome they stopped is one quiet row for three days, and then the questions come", () => {
  const now = at("2027-01-05T18:00:00");
  let d = with_(emptyData(), ...stopOnramp(emptyData(), newOnramp(), now));
  const asks = (iso: string) =>
    todayPlan(d, at(iso), days).more.flatMap((a) => (a.kind === "questions" ? [a.which] : []));
  expect(kinds(d, "2027-01-05T18:05:00")).toEqual(["first", "lesson", "questions"]);
  expect(asks("2027-01-06T10:00:00")).toEqual(["setup"]);
  expect(asks("2027-01-08T10:00:00")).toEqual(["home"]);
  d = with_(d, ...closeLater(d, "home", true, at("2027-01-08T10:05:00")));
  expect(asks("2027-01-08T10:10:00")).toEqual([]);
  expect(asks("2027-01-09T10:00:00")).toEqual(["habits"]);
});

test("in the day: what is due, then the lesson, with at most three rows", () => {
  const d = with_(
    onramped("2027-01-01T10:00:00"),
    doneDay("me-1", "2027-01-01T10:30:00"),
    lookBack("2027-01-01"),
    waiting("p", "2027-01-03"),
  );
  expect(kinds(d, "2027-01-03T09:00:00")).toEqual([
    "day",
    "waiting",
    "yesterday",
    "questions",
    "lesson",
  ]);
  expect(kinds(d, "2027-01-03T19:00:00")).toEqual([
    "evening",
    "lookBack",
    "yesterday",
    "waiting",
    "questions",
  ]);
  // One lesson a day is plenty, and nothing takes its place.
  const read = with_(d, doneDay("me-2", "2027-01-03T08:00:00"), lookBack("2027-01-02"));
  const quiet = with_(read, ...closeLater(read, "home", true, at("2027-01-03T08:30:00")));
  const { pauses: _none, ...rest } = quiet;
  expect(kinds({ ...rest, pauses: {} }, "2027-01-03T09:00:00")).toEqual([
    "quiet",
    "rest",
    "lookBack",
  ]);
});

test("the evening ends in rest, with nothing left on the list", () => {
  const d = with_(settled(), lookBack("2027-01-08"), waiting("p", "2027-01-08"));
  expect(kinds(d, "2027-01-08T19:00:00")).toEqual(["done", "rest"]);
  // Written early: the day is done, and what is due can still be reached.
  expect(kinds(d, "2027-01-08T15:00:00")).toEqual(["done", "rest", "waiting"]);
});

test("something left undecided stops leading after a day, and is never pressed", () => {
  const d = with_(settled(), waiting("p", "2027-01-08"));
  expect(kinds(d, "2027-01-08T09:00:00")).toEqual(["day", "waiting", "lookBack"]);
  const later = with_(d, lookBack("2027-01-11"));
  expect(kinds(later, "2027-01-12T09:00:00")).toEqual(["quiet", "rest", "waiting", "lookBack"]);
});

test("after the last lesson a step in their room leads, with a day off after each", () => {
  const d = with_(settled(), kitchen);
  expect(todayPlan(d, at("2027-01-08T09:00:00"), days).primary).toMatchObject({
    kind: "roomStep",
    route: "/room/k",
    room: "Kitchen",
    step: "Clear the table",
  });
  const room = d.rooms.k!;
  const more = [
    { ...room.steps[0]!, doneAt: at("2027-01-08T10:00:00") },
    { ...room.steps[0]!, id: "t", text: "Set the table" },
  ];
  const done = with_(d, put("rooms", { ...room, steps: more }));
  expect(kinds(done, "2027-01-09T09:00:00")).toEqual(["quiet", "rest", "yesterday", "lookBack"]);
  expect(kinds(done, "2027-01-11T09:00:00").slice(0, 2)).toEqual(["day", "roomStep"]);
  // While there are lessons, they lead.
  const { course, ...others } = d;
  const { "me-3": _last, ...read } = course;
  expect(kinds({ ...others, course: read }, "2027-01-08T09:00:00")[1]).toBe("lesson");
});

test("what they left half-done is held out by name", () => {
  let d = with_(settled(), ...keepDraft(settled(), "lookBack", { "2027-01-08": {} }, 1));
  const row = (iso: string, kind: string) => {
    const plan = todayPlan(d, at(iso), days);
    return [plan.primary, ...plan.more].find((a) => a.kind === kind);
  };
  // Begun this afternoon, still open tomorrow, also after tomorrow's own look-back.
  expect(row("2027-01-08T15:00:00", "lookBack")).toMatchObject({ started: true });
  // It leads that day, once, and stays in sight in the evening.
  expect(kinds(d, "2027-01-09T09:00:00")).toEqual(["day", "yesterday", "lookBack"]);
  expect(kinds(d, "2027-01-09T20:00:00")).toEqual(["evening", "lookBack", "yesterday"]);
  expect(row("2027-01-09T09:00:00", "yesterday")).toMatchObject({ started: true });
  d = with_(d, lookBack("2027-01-09"));
  expect(kinds(d, "2027-01-09T21:00:00")).toEqual(["done", "rest", "yesterday"]);

  const open = {
    area: "Workbench",
    roomId: null,
    trail: ["area", "guess", "sorting"],
    timer: { startedAt: null, counted: 200_000 },
  };
  d = with_(settled(), ...keepDraft(settled(), "sort", open, at("2027-01-07T20:00:00")));
  expect(row("2027-01-08T09:00:00", "place")).toEqual({
    kind: "place",
    sortId: null,
    running: false,
    area: "Workbench",
    room: null,
    minutes: 3,
    route: "/sort",
    open: true,
  });
  // One door to it.
  const help = todayPlan(d, at("2027-01-08T09:00:00"), days).helpNow.map((h) => h.kind);
  expect(help).toEqual(["tempted", "stuck"]);
  const sort = { id: "s", ...stamps, journalDate: "2027-01-07", area: "Desk", actualSeconds: 600 };
  d = with_(settled(), put("sorts", { ...sort, unfinished: true } as SortSession));
  expect(row("2027-01-08T09:00:00", "place")).toMatchObject({
    area: "Desk",
    minutes: 10,
    route: "/sort?again=s",
  });
  // For three days, and one they put down to go on later for a week. After that they find it.
  expect(row("2027-01-10T09:00:00", "place")).toBeTruthy();
  expect(row("2027-01-11T09:00:00", "place")).toBeUndefined();
  // Never on the day they stopped, and not after it was too much or they put the offer away.
  expect(row("2027-01-07T20:00:00", "place")).toBeUndefined();
  for (const leaveAlone of ["tooMuch", "putAway"] as const) {
    d = with_(settled(), put("sorts", { ...sort, unfinished: true, leaveAlone } as SortSession));
    expect(row("2027-01-08T09:00:00", "place")).toBeUndefined();
  }
});

test("a sort that is still running shows the time that the sort shows", () => {
  const started = at("2027-01-08T14:00:00");
  const open = {
    area: "Magazines",
    roomId: null,
    trail: ["area", "guess", "sorting"],
    timer: { startedAt: started, counted: 0 },
    earlier: 5 * 60_000,
  };
  const d = with_(settled(), ...keepDraft(settled(), "sort", open, started));
  const row = (time: string) =>
    todayPlan(d, at(time), days).more.find((a) => a.kind === "place") as object;
  expect(row("2027-01-08T14:16:00")).toMatchObject({ running: true, minutes: 16 });
  // Nobody sorts all night: it stopped when the app was last seen, and the first five count again.
  expect(row("2027-01-09T09:00:00")).toMatchObject({ running: false, minutes: 5 });
});

test("a hard day is quiet: rest, someone to talk to, and nothing to start", () => {
  const all = with_(unsafe(settled(), "exits"), waiting("p", "2027-01-08"), kitchen);
  const hard = (extra: ReturnType<typeof put>) => todayPlan(with_(all, extra), at(evening), days);
  const evening = "2027-01-08T20:00:00";
  const written = hard(lookBack("2027-01-08", 1));
  expect(written).toMatchObject({ mood: "hard", primary: { kind: "rest" }, more: [] });
  expect(written.helpNow.map((h) => h.kind)).toEqual(["tempted", "talk"]);
  const sort = { id: "s", ...stamps, journalDate: "2027-01-08", end: 8, letGoPlan: null };
  const sorted = hard(put("sorts", sort as SortSession));
  expect(sorted.mood).toBe("hard");
  expect(sorted.more.map((a) => a.kind)).toEqual(["lookBack"]);
});

test("where something without a spot ended up is asked once, some days later", () => {
  const took = put("pauses", {
    id: "saw",
    ...stamps,
    journalDate: "2027-01-05",
    item: "Table saw",
    outcome: "took",
    waitResult: null,
    answers: { whereLive: "no" },
  } as PauseRecord);
  let d = with_(settled(), took);
  expect(kinds(d, "2027-01-08T09:00:00")).not.toContain("endedUp");
  const asked = todayPlan(d, at("2027-01-09T09:00:00"), days).more;
  expect(asked).toContainEqual({ kind: "endedUp", route: null, pauseId: "saw", item: "Table saw" });
  d = with_(d, ...sayWhereItIs(d, "saw", "notYet", at("2027-01-09T09:05:00")));
  expect(kinds(d, "2027-01-20T09:00:00")).not.toContain("endedUp");
  expect(sayWhereItIs(d, "saw", "notYet", 5)).toEqual([]);
  d = with_(d, ...unsayWhereItIs(d, "saw", at("2027-01-09T09:06:00")));
  expect(kinds(d, "2027-01-09T09:07:00")).toContain("endedUp");
});

test("the check comes after four weeks, then every four weeks", () => {
  const { checkIns: _none, ...rest } = settled();
  const unchecked = { ...rest, checkIns: {} };
  expect(kinds(unchecked, "2027-01-28T09:00:00")).not.toContain("checkIn");
  expect(kinds(unchecked, "2027-01-29T09:00:00")).toContain("checkIn");
  expect(kinds(settled(), "2027-02-03T09:00:00")).not.toContain("checkIn");
  expect(kinds(settled(), "2027-02-04T09:00:00")).toContain("checkIn");
});

test("yesterday is offered after a day of use until its page closes, never after a gap", () => {
  const d = with_(settled(), lookBack("2027-01-08"));
  expect(kinds(d, "2027-01-10T09:00:00")).toContain("yesterday");
  expect(kinds(d, "2027-01-10T19:00:00")).toEqual(["evening", "lookBack", "yesterday"]);
  expect(kinds(d, "2027-01-20T09:00:00")).toEqual(["again", "rest", "lookBack"]);
});

test("the evening reminder is offered once, after a first look-back", () => {
  expect(reminderToOffer(onramped("2027-01-01T10:00:00"))).toBe(false);
  const d = settled();
  expect(reminderToOffer(d)).toBe(true);
  const offered = with_(d, patchMain(d, "settings", { reminderOffered: "2027-01-08" }, 2));
  expect(reminderToOffer(offered)).toBe(false);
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

test("a let-go pile leads Today from the evening of its day, by the words they gave it", () => {
  const plan = { way: "donate", when: "2027-01-08", done: false } as const;
  const sort = { ...stamps, journalDate: "2027-01-07", area: "Hall shelf", letGoPlan: plan };
  const box = { id: "b", ...stamps, label: "Cables", outcome: "letGo", letGoPlan: plan };
  const d = with_(
    settled(),
    put("sorts", { id: "s", ...sort, letGoWhat: "Old towels" } as SortSession),
    put("maybeBoxes", box as MaybeBox),
  );
  expect(kinds(d, "2027-01-08T09:00:00")).not.toContain("letGo");
  expect(kinds(d, "2027-01-08T19:00:00")).toContain("letGo");
  // The next morning each of them is asked about.
  const { primary, more } = todayPlan(d, at("2027-01-09T09:00:00"), days);
  expect(primary).toEqual({
    kind: "letGo",
    route: null,
    from: "sort",
    id: "s",
    way: "donate",
    what: "Old towels",
    item: "Hall shelf",
  });
  expect(more).toContainEqual({
    ...primary,
    from: "maybeBox",
    id: "b",
    what: null,
    item: "Cables",
  });
  const quiet = with_(d, patchMain(d, "settings", { discreet: true }, 2));
  expect(todayPlan(quiet, at("2027-01-09T09:00:00"), days).primary).toMatchObject({
    what: null,
    item: null,
  });
});

test("a thing left for later today comes up in the evening, with what they said about it", () => {
  const later = (patch: Partial<PauseRecord>) => {
    const { value } = waiting("p", "2027-01-08");
    const waitFrom = at("2027-01-08T18:00:00");
    return with_(settled(), put("pauses", { ...(value as PauseRecord), waitFrom, ...patch }));
  };
  expect(kinds(later({}), "2027-01-08T14:01:00")).not.toContain("waiting");
  expect(kinds(later({}), "2027-01-08T18:00:00")).toContain("waiting");
  const said = (patch: Partial<PauseRecord>, discreet = false) => {
    const d = with_(later(patch), patchMain(emptyData(), "settings", { discreet }, 2));
    const plan = todayPlan(d, at("2027-01-08T18:00:00"), days);
    return [plan.primary, ...plan.more].find((a) => a.kind === "waiting");
  };
  const door = { kind: "waiting", route: "/pause/waiting", count: 1 };
  const noSpot = { answers: { whereLive: "no" }, place: "post" } as const;
  expect(said(noSpot)).toEqual({ ...door, item: "Blue lamp", noSpot: true });
  // Without a name it goes by where it was, except on a screen others may see.
  expect(said({ ...noSpot, item: "" })).toEqual({
    ...door,
    item: null,
    place: "post",
    noSpot: true,
  });
  expect(said({ item: "", place: "other", placeSkipped: true })).toEqual({ ...door, item: null });
  expect(said({ item: "", place: "post" }, true)).toEqual({ ...door, item: null });
});

test("what has to leave to make room is asked about like a let-go pile", () => {
  const { value } = waiting("p", "2027-01-08");
  const plan = { way: null, when: "2027-01-08", done: false };
  const chair = {
    ...(value as PauseRecord),
    waitResult: "took",
    updatedAt: at("2027-01-07T12:00:00"),
  } as const;
  const d = with_(
    settled(),
    put("pauses", { ...chair, letGoWhat: "The loose chair", letGoPlan: plan }),
  );
  const evening = "2027-01-08T19:00:00";
  const ref = { from: "pause", id: "p" } as const;
  expect(kinds(d, "2027-01-08T09:00:00")).not.toContain("letGo");
  const asked = todayPlan(d, at(evening), days);
  expect([asked.primary, ...asked.more]).toContainEqual({
    kind: "letGo",
    route: null,
    ...ref,
    way: null,
    what: "The loose chair",
    item: null,
  });
  const after = (answer: LeavingAnswer) => with_(d, ...answerLeaving(d, ref, answer, at(evening)));
  expect(leavingPlanOf(after("left"), ref)).toEqual({
    ...plan,
    done: true,
    leftOn: "2027-01-08",
  });
  expect(leavingPlanOf(after("tomorrow"), ref)).toEqual({
    ...plan,
    when: "2027-01-09",
    notToday: "2027-01-08",
  });
  expect(leavingPlanOf(after("kept"), ref)).toBeNull();
  for (const answer of ["left", "tomorrow", "kept"] as const) {
    expect(kinds(after(answer), evening)).not.toContain("letGo");
    // The day they decided about the chair itself stays what it was.
    expect(decidedOn(after(answer).pauses.p!)).toBe("2027-01-07");
    const undone = with_(after(answer), ...undoLeaving(after(answer), ref, plan, 9));
    expect(leavingPlanOf(undone, ref)).toEqual(plan);
  }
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

test("lines come in a mixed order, all of them before any comes back, and never twice running", () => {
  for (const n of [2, 3, 5, 8]) {
    const lines = Array.from({ length: n }, (_, i) => i) as [number, ...number[]];
    const got = Array.from({ length: 40 * n }, (_, i) =>
      lineFor(lines, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)),
    );
    expect(got.some((line, i) => line === got[i + 1])).toBe(false);
    // Rounds start on a fixed day. This list starts somewhere inside one.
    const from = (start: number) =>
      Array.from({ length: 38 }, (_, r) => got.slice(start + r * n, start + (r + 1) * n));
    const rounds = [...Array(n).keys()]
      .map(from)
      .find((all) => all.every((round) => new Set(round).size === n));
    expect(rounds).toBeDefined();
    if (n > 3) expect(new Set(rounds!.map(String)).size).toBeGreaterThan(5);
  }
});
