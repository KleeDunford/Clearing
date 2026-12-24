import { noteLessonShown } from "../course";
import type { Lesson } from "../course";
import { applyChanges, emptyData, keepDraft, patchMain, profileOf, put, settingsOf } from "../data";
import { noteWorthKnowing, ruleAbout } from "../insights";
import { decidedOn, markRuleOffered, ruleToOffer } from "../pause";
import {
  changeHope,
  closeLater,
  finishOnramp,
  keepOnramp,
  newOnramp,
  stopOnramp,
} from "../roadmap";
import { addOwnWords } from "../reframes";
import { addRoom, ratingsOf } from "../rooms";
import {
  doLetterStep,
  doSafetyStep,
  safetyForToday,
  safetyNotToday,
  saveLetter,
  sayHowItWent,
} from "../safety";
import type {
  Change,
  Collections,
  Data,
  HabitKey,
  MaybeBox,
  PauseRecord,
  Reflection,
  SafetyItem,
  SortSession,
} from "../types";
import { answerLeaving, leavingPlanOf, stillLeaving, undoLeaving } from "../sort";
import type { LeavingAnswer } from "../sort";
import { addDays } from "../time";
import {
  isEvening,
  isPastMidnight,
  lineFor,
  noteShown,
  notHereYet,
  askWhereTomorrow,
  putAway,
  answerOffer,
  habitToTakeUp,
  rateOnToday,
  reminderToOffer,
  roomToAskAbout,
  sayWhereItIs,
  showsHope,
  todayPlan,
  undoOffer,
  undoPutAway,
  unrateOnToday,
  unsayWhereItIs,
  withAskedOn,
  withLeadAsRow,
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
    ...{ homeSpot: "", messageToSelf: "" },
  } as PauseRecord);
/** In a browser, where no reminder is offered. */
const planFor = (d: Data, iso: string) => todayPlan(d, at(iso), days, { browser: true });
const kinds = (d: Data, iso: string) => {
  const p = planFor(d, iso);
  return [p.mood, p.primary.kind, ...p.more.map((a) => a.kind)];
};
const helps = (d: Data, iso: string) => planFor(d, iso).helpNow.map((h) => h.kind);

const checkIn = (journalDate: string) =>
  put("checkIns", { id: journalDate, ...stamps, journalDate } as Collections["checkIns"]);

const unsafe = (d: Data, ...items: SafetyItem[]) =>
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
    patchMain(d, "settings", { backedUpAt: 1 }, 1),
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
  expect(kinds(emptyData(), "2027-01-05T10:00:00")).toEqual(["day", "welcome"]);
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
  expect(kinds(d, "2027-01-09T10:00:00")).toEqual(["day", "welcome"]);
  const now = at("2027-01-09T10:00:00");
  d = with_(d, ...finishOnramp(d, { ...newOnramp(), audience: "me" }, now));
  expect(kinds(d, "2027-01-09T10:05:00")).toEqual(["day", "lesson"]);
});

test("the first day is the lesson, then the evening's look-back, then rest, and nothing else", () => {
  let d = with_(onramped("2027-01-05T10:00:00"), waiting("p", "2027-01-06"));
  expect(kinds(d, "2027-01-05T10:05:00")).toEqual(["day", "lesson"]);
  expect(helps(d, "2027-01-05T10:05:00")).toEqual(["tempted", "sort", "stuck"]);
  // In the evening the lesson still leads, for someone who has only now begun.
  expect(kinds(d, "2027-01-05T19:00:00")).toEqual(["day", "lesson", "lookBack"]);
  d = with_(d, doneDay("me-1", "2027-01-05T10:10:00"));
  expect(planFor(d, "2027-01-05T10:15:00")).toMatchObject({
    primary: { kind: "rest", until: "evening" },
    more: [],
  });
  expect(kinds(d, "2027-01-05T19:00:00")).toEqual(["day", "lookBack"]);
  d = with_(d, lookBack("2027-01-05"));
  expect(kinds(d, "2027-01-05T20:00:00")).toEqual(["done", "rest"]);
});

test("a way out that isn't clear leads, over the lesson, and other unsafe things have their row", () => {
  let d = unsafe(onramped("2027-01-05T18:00:00"), "bed", "paths");
  expect(planFor(d, "2027-01-05T18:05:00").primary).toEqual({
    kind: "safety",
    item: "paths",
    state: "problem",
    route: "/safety?item=paths",
  });
  // Not today: the lesson is next, the other thing has its row, and tomorrow the path is back.
  d = with_(d, ...safetyNotToday(d, "paths", at("2027-01-05T18:10:00")));
  expect(kinds(d, "2027-01-05T18:15:00")).toEqual(["day", "lesson", "lookBack", "safety"]);
  expect(kinds(d, "2027-01-06T10:00:00").slice(0, 2)).toEqual(["day", "safety"]);
  d = unsafe(onramped("2027-01-01T10:00:00"), "alarms");
  expect(kinds(d, "2027-01-02T10:00:00").slice(0, 3)).toEqual(["day", "lesson", "safety"]);
  d = unsafe(settled(), "exits");
  expect(kinds(d, "2027-01-08T19:00:00")).toEqual(["day", "safety", "lookBack"]);
  // With a step of it done today, the evening is for looking back on it.
  const did = with_(d, ...doSafetyStep(d, "exits", "Clear the door", at("2027-01-08T10:00:00")));
  expect(kinds(did, "2027-01-08T12:00:00")).toEqual(["day", "safety"]);
  expect(kinds(did, "2027-01-08T19:00:00")).toEqual(["day", "lookBack", "safety"]);
  // Once the day is written, it can wait until tomorrow.
  expect(kinds(with_(d, lookBack("2027-01-08")), "2027-01-08T20:00:00")).toEqual(["done", "rest"]);
  // As long as anything isn't right, it is there.
  expect(kinds(unsafe(settled(), "bed"), "2027-01-08T10:00:00")).toContain("safety");
});

test("a safety step nobody takes up stops leading and stays in its row, except with a letter", () => {
  let d = unsafe(onramped("2027-01-01T10:00:00"), "exits");
  const on = (day: string, data = d) => {
    const now = `${day}T10:00:00`;
    expect(kinds(data, now)).toContain("safety");
    return planFor(data, now).primary.kind === "safety";
  };
  const show = (day: string) => {
    const now = at(`${day}T10:00:00`);
    const { primary, more } = todayPlan(d, now, days);
    d = with_(d, ...noteShown(d, [primary, ...more], now));
    // Looking again on the same day is nothing new.
    expect(noteShown(d, [primary, ...more], now)).toEqual([]);
  };
  // Days away don't count: only the days it was there.
  for (const day of ["08", "09", "10", "13", "14"]) {
    expect(on(`2027-01-${day}`)).toBe(true);
    show(`2027-01-${day}`);
  }
  expect(on("2027-01-14")).toBe(true);
  expect([on("2027-01-15"), on("2027-01-20"), on("2027-01-21")]).toEqual([false, false, true]);
  show("2027-01-21");
  expect([on("2027-01-22"), on("2027-01-28")]).toEqual([false, true]);
  const letter = { from: "landlord", day: "2027-01-29" } as const;
  expect(on("2027-01-22", with_(d, ...saveLetter(d, letter, at("2027-01-21T10:00:00"))))).toBe(
    true,
  );
  const did = with_(d, ...doSafetyStep(d, "exits", "Clear the door", at("2027-01-22T10:00:00")));
  expect(on("2027-01-22", did)).toBe(true);
  expect(on("2027-01-23", did)).toBe(true);
});

test("with a letter what isn't right at home leads, whatever it is, and never a lesson", () => {
  const letter = { from: "city", day: "2027-01-10" } as const;
  let d = unsafe(onramped("2027-01-01T10:00:00"), "outlets", "alarms");
  d = with_(d, ...saveLetter(d, letter, at("2027-01-02T09:00:00")));
  const lead = (iso: string) => planFor(d, iso).primary;
  expect(lead("2027-01-08T10:00:00")).toMatchObject({ kind: "safety", item: "housing" });
  // Left alone for a week, it still leads.
  for (const day of ["02", "03", "04", "05", "06", "07"]) {
    const now = `2027-01-${day}T10:00:00`;
    d = with_(d, ...noteShown(d, [lead(now)], at(now)));
  }
  expect(lead("2027-01-08T10:00:00").kind).toBe("safety");
  // All of it put off today: the lesson is there to read, and doesn't lead.
  const now = at("2027-01-08T10:00:00");
  let off = d;
  for (let next = safetyForToday(off, "2027-01-08"); next; next = safetyForToday(off, "2027-01-08"))
    off = with_(off, ...safetyNotToday(off, next.item, now));
  expect(kinds(off, "2027-01-08T10:00:00").slice(1, 3)).toEqual(["lesson", "questions"]);

  // In the evening it is what they did for it today, and what is next.
  expect(kinds(d, "2027-01-08T19:00:00").slice(1, 4)).toEqual(["safety", "lookBack", "lesson"]);
  d = with_(d, ...doLetterStep(d, "call", now));
  d = with_(d, ...doSafetyStep(d, "alarms", "Buy batteries", now));
  expect(lead("2027-01-08T15:00:00").kind).toBe("safety");
  expect(lead("2027-01-08T19:00:00")).toMatchObject({
    kind: "lookBack",
    soFar: {
      did: [
        { kind: "step", item: "alarms", step: "Buy batteries" },
        { kind: "letter", from: "city", step: "call" },
      ],
      next: { item: "housing" },
    },
  });
});

test("the day after an inspection comes how it went, until they say or skip it", () => {
  const letter = { from: "landlord", day: "2027-01-08" } as const;
  const d = with_(settled(), ...saveLetter(settled(), letter, at("2027-01-05T09:00:00")));
  const lead = (data: Data, iso: string) => planFor(data, iso).primary.kind;
  expect(lead(d, "2027-01-08T10:00:00")).toBe("visit");
  expect([lead(d, "2027-01-09T10:00:00"), lead(d, "2027-01-09T20:00:00")]).toEqual([
    "letterWent",
    "letterWent",
  ]);
  const now = at("2027-01-09T10:00:00");
  for (const how of ["passed", "back", null] as const)
    expect(lead(with_(d, ...sayHowItWent(d, how, now)), "2027-01-09T10:00:00")).not.toBe(
      "letterWent",
    );
});

test("while names are hidden the letter is there on its day, after it and until a new day, and nothing says what it is", () => {
  const letter = { from: "landlord", day: "2027-01-08", about: "10 in the morning" } as const;
  let d = with_(settled(), ...saveLetter(settled(), letter, at("2027-01-05T09:00:00")));
  d = with_(d, patchMain(d, "settings", { discreet: true }, 1));
  const quiet = { kind: "quietLetter", route: "/safety/letter", day: "2027-01-08" };
  expect(planFor(d, "2027-01-08T10:00:00").primary).toEqual({ ...quiet, say: "today" });
  expect(planFor(d, "2027-01-09T10:00:00").primary).toEqual({ ...quiet, say: "went" });
  d = with_(d, ...sayHowItWent(d, "back", at("2027-01-09T10:00:00")));
  const { more } = planFor(d, "2027-01-12T10:00:00");
  expect(more.find((a) => a.kind === "quietLetter")).toMatchObject({
    ...{ say: "back", route: "/safety/letter?edit=new" },
  });
});

test("on the day itself the inspection leads, over all the rest, until the day is written", () => {
  let d = unsafe(settled(), "paths");
  d = with_(d, waiting("p", "2027-01-11"), doneDay("me-1", "2027-01-01T10:30:00"));
  const letter = { from: "landlord", day: "2027-01-11", about: "10 in the morning" } as const;
  d = with_(d, ...saveLetter(d, letter, at("2027-01-05T09:00:00")));
  for (const hour of ["08", "15", "19"])
    expect(planFor(d, `2027-01-11T${hour}:00:00`).primary).toEqual({
      ...{ kind: "visit", route: "/safety/send" },
      ...{ from: "landlord", about: "10 in the morning" },
    });
  const written = with_(d, lookBack("2027-01-11"));
  expect(kinds(written, "2027-01-11T12:00:00").slice(0, 3)).toEqual(["done", "rest", "visit"]);
  expect(kinds(written, "2027-01-11T20:00:00")).toEqual(["done", "rest", "waiting"]);
  // The evening before, the home has nothing more for tomorrow.
  d = with_(d, ...doSafetyStep(d, "paths", "One", at("2027-01-10T10:00:00")));
  expect(planFor(d, "2027-01-10T19:00:00").primary).toMatchObject({ soFar: { next: null } });
});

test("they're coming back: one row every day, until there is a new day or it is settled", () => {
  const letter = { from: "landlord", day: "2027-01-08" } as const;
  let d = with_(settled(), ...saveLetter(settled(), letter, at("2027-01-05T09:00:00")));
  d = with_(d, ...["a", "b", "c", "e"].map((id) => waiting(id, "2027-01-09")));
  d = with_(d, ...sayHowItWent(d, "back", at("2027-01-09T10:00:00")));
  for (const iso of ["2027-01-09T10:00:00", "2027-01-09T19:00:00", "2027-02-20T10:00:00"]) {
    expect(planFor(d, iso).primary.kind).not.toBe("letterBack");
    expect(kinds(d, iso)).toContain("letterBack");
  }
  const again = { from: "landlord", day: "2027-02-25" } as const;
  const known = with_(d, ...saveLetter(d, again, at("2027-01-10T10:00:00")));
  expect(kinds(known, "2027-01-10T11:00:00")).not.toContain("letterBack");
});

test("with a letter a step in a room comes before a lesson, and once all is done the way to a room", () => {
  const start = onramped("2027-01-01T10:00:00");
  const letter = { from: "landlord", day: "2027-01-29" } as const;
  let d = with_(start, ...saveLetter(start, letter, at("2027-01-02T09:00:00")));
  // While there is something to do for it, that leads, and the step in a room is over the lesson.
  const both = with_(d, kitchen);
  expect(kinds(both, "2027-01-04T10:00:00").slice(1, 4)).toEqual(["safety", "roomStep", "lesson"]);
  for (const step of ["note", "names", "someone", "list"] as const)
    d = with_(d, ...doLetterStep(d, step, at("2027-01-03T10:00:00")));
  const now = "2027-01-04T10:00:00";
  expect(planFor(d, now).primary).toMatchObject({ toPick: true, route: "/rooms", room: null });
  const { steps, ...bare } = (kitchen as { value: Collections["rooms"] }).value;
  const noStep = with_(d, put("rooms", { ...bare, steps: [] }));
  expect(planFor(noStep, now).primary).toMatchObject({ toPick: true, route: "/room/k" });
  const room = with_(d, kitchen);
  expect(planFor(room, now).primary).toEqual({
    ...{ kind: "roomStep", route: "/room/k", room: "Kitchen", step: "Clear the table" },
  });
  // One is enough for a day, and in the evening it is on the card of what they did.
  const did = with_(
    room,
    put("rooms", { ...bare, steps: [{ ...steps[0]!, doneAt: at("2027-01-04T11:00:00") }] }),
  );
  expect(kinds(did, "2027-01-04T12:00:00")).not.toContain("roomStep");
  expect(planFor(did, "2027-01-04T19:00:00").primary).toMatchObject({
    soFar: { did: [{ kind: "room", step: "Clear the table" }] },
  });
  // Nobody is sent to the rooms on the day itself, and with the letter behind them it is as before.
  expect(kinds(room, "2027-01-29T10:00:00")).not.toContain("roomStep");
  const settledNow = with_(room, ...sayHowItWent(room, "passed", at(now)));
  expect(kinds(settledNow, now)).not.toContain("roomStep");
});

test("the same lesson leads for three days, and then another takes its place", () => {
  let d = onramped("2027-01-01T10:00:00");
  const on = (day: string) => {
    const lead = planFor(d, `${day}T10:00:00`).primary;
    return lead.kind === "lesson" ? lead.dayId : null;
  };
  for (const day of ["2027-01-01", "2027-01-02", "2027-01-05"]) {
    expect(on(day)).toBe("me-1");
    d = with_(d, ...noteLessonShown(d, "me-1", at(`${day}T10:00:00`)));
  }
  // The page doesn't change under their hands that day.
  expect(on("2027-01-05")).toBe("me-1");
  expect(on("2027-01-06")).not.toBe("me-1");
  // Opened: it is one they are in the middle of.
  d = with_(
    d,
    put("course", {
      id: "me-1",
      createdAt: at("2027-01-05T10:30:00"),
      updatedAt: at("2027-01-05T10:30:00"),
      completedAt: null,
    } as Collections["course"]),
  );
  expect(on("2027-01-06")).toBe("me-1");
});

test("someone who left after the first run comes back to the first lesson", () => {
  const d = onramped("2027-01-01T10:00:00");
  expect(kinds(d, "2027-01-09T10:00:00").slice(0, 2)).toEqual(["again", "lesson"]);
  expect(kinds(d, "2027-01-09T20:00:00").slice(0, 2)).toEqual(["again", "lookBack"]);
});

test("a welcome they stopped is one quiet row for three days, and then the questions come", () => {
  const now = at("2027-01-05T18:00:00");
  let d = with_(emptyData(), ...stopOnramp(emptyData(), newOnramp(), now));
  const asks = (iso: string) =>
    planFor(d, iso).more.flatMap((a) => (a.kind === "questions" ? [a.which] : []));
  expect(kinds(d, "2027-01-05T18:05:00")).toEqual(["day", "lesson", "lookBack", "questions"]);
  expect(asks("2027-01-06T10:00:00")).toEqual(["setup"]);
  expect(asks("2027-01-08T10:00:00")).toEqual(["home"]);
  d = with_(d, ...closeLater(d, "home", true, at("2027-01-08T10:05:00")));
  expect(asks("2027-01-08T10:10:00")).toEqual([]);
  expect(asks("2027-01-09T10:00:00")).toEqual(["habits"]);
});

test("one X on a question means no more questions for a week, whatever they are about", () => {
  const now = at("2027-01-05T18:00:00");
  let d = with_(emptyData(), ...stopOnramp(emptyData(), newOnramp(), now));
  const about = ["questions", "endedUp", "checkIn", "offer"];
  const asked = (iso: string) => {
    const { more } = todayPlan(d, at(iso), days);
    return more.find((a) => about.includes(a.kind));
  };
  const before = d;
  const away = (iso: string) => {
    const question = asked(iso)!;
    d = with_(d, ...putAway(d, question, at(iso)));
    // Pressed twice is pressed once.
    expect(putAway(d, question, at(iso))).toEqual([]);
    return question;
  };
  const first = away("2027-01-05T18:05:00");
  expect(first).toMatchObject({ which: "setup" });
  for (const day of ["05", "06", "07", "08", "11"])
    expect(asked(`2027-01-${day}T20:00:00`)).toBeUndefined();
  const undone = with_(d, ...undoPutAway(d, first, before, now));
  expect(todayPlan(undone, now, days).more.at(-1)).toMatchObject({ which: "setup" });
  // A week later there is one, and the same one put away twice is not asked again.
  expect(away("2027-01-12T20:00:00")).toMatchObject({ which: "home" });
  expect(away("2027-01-19T20:00:00")).toMatchObject({ which: "home" });
  expect(asked("2027-01-26T20:00:00")).toMatchObject({ which: "habits" });
});

test("anything else it offers is away for a week with one X, and can come back at once", () => {
  const d = with_(unsafe(settled(), "exits"), kitchen);
  const now = at("2027-01-11T09:00:00");
  const { primary, more } = planFor(d, "2027-01-11T09:00:00");
  expect([primary.kind, ...more.map((a) => a.kind)]).toEqual(["safety", "offer", "roomStep"]);
  for (const action of [primary, ...more]) {
    const away = with_(d, ...putAway(d, action, now));
    expect(kinds(away, "2027-01-11T09:00:00")).not.toContain(action.kind);
    // Something unsafe is there again tomorrow.
    const unsafeOne = action.kind === "safety";
    expect(kinds(away, "2027-01-12T09:00:00").includes(action.kind)).toBe(unsafeOne);
    expect(kinds(away, "2027-01-17T09:00:00").includes(action.kind)).toBe(unsafeOne);
    expect(kinds(away, "2027-01-18T09:00:00")).toContain(action.kind);
    const back = with_(away, ...undoPutAway(away, action, d, now));
    expect(kinds(back, "2027-01-11T09:00:00")).toEqual(kinds(d, "2027-01-11T09:00:00"));
  }
  // The look-back too, and then nothing says that it will be there tonight.
  const evening = at("2027-01-08T19:00:00");
  const quiet = settled();
  const noLookBack = with_(
    quiet,
    ...putAway(quiet, todayPlan(quiet, evening, days).primary, evening),
  );
  expect(planFor(noLookBack, "2027-01-09T10:00:00").primary).toMatchObject({ until: "nothing" });
  expect(kinds(noLookBack, "2027-01-09T19:00:00")[1]).toBe("rest");
  // What they said they'd come back to has no X.
  const thing = with_(quiet, waiting("p", "2027-01-08"));
  expect(putAway(thing, planFor(thing, "2027-01-08T09:00:00").primary, now)).toEqual([]);
});

test("taking one X back leaves the others where they are", () => {
  const d = with_(unsafe(settled(), "exits"), kitchen);
  const now = at("2027-01-11T09:00:00");
  const [first, , room] = [
    planFor(d, "2027-01-11T09:00:00").primary,
    ...planFor(d, "2027-01-11T09:00:00").more,
  ];
  const one = with_(d, ...putAway(d, first!, now));
  const both = with_(one, ...putAway(one, room!, now));
  const back = with_(both, ...undoPutAway(both, first!, d, now));
  expect(kinds(back, "2027-01-11T09:00:00")).toContain("safety");
  expect(kinds(back, "2027-01-11T09:00:00")).not.toContain("roomStep");
});

test("once the card is answered, what would lead next is the first row, and nothing is lost", () => {
  const d = with_(settled(), ...["a", "b", "c", "e", "f"].map((id) => waiting(id, "2027-01-08")));
  const plan = planFor(d, "2027-01-08T09:00:00");
  // Four under the card. A row that says "1 more is waiting" would take the place of that one.
  expect([plan.more.length, plan.waiting.length]).toEqual([4, 0]);
  const after = withLeadAsRow(plan);
  expect(after.more[0]).toBe(plan.primary);
  expect([after.more.length, after.waiting.length]).toEqual([3, 2]);
  // A rest is nothing to do, so it is never a row.
  const quiet = { ...plan, primary: { kind: "rest", route: null, until: "nothing" } as const };
  expect(withLeadAsRow(quiet)).toBe(quiet);
});

test("an answer to a gentle question can be taken back whole", () => {
  const d = settled();
  const now = at("2027-01-11T09:00:00");
  const offer = { kind: "suggestion", change: { habit: "pause", reason: "cameIn" } } as const;
  const yes = with_(d, ...answerOffer(d, offer, true, now));
  expect(profileOf(yes).roadmap[0]).toBe("pause");
  const back = with_(yes, ...undoOffer(d, now));
  expect(profileOf(back).roadmap).toEqual(profileOf(d).roadmap);
  expect(settingsOf(back).askedOn).toBeUndefined();
});

test("their wish stays until they take it away, and never stands on a shared screen", () => {
  const none = onramped("2027-01-05T20:00:00");
  expect(showsHope(none)).toBe(false);
  const d = with_(none, ...changeHope(none, "Pass the inspection", 2));
  expect(showsHope(d)).toBe(true);
  expect(showsHope(with_(d, patchMain(d, "settings", { discreet: true }, 1)))).toBe(false);
  expect(showsHope(with_(d, ...changeHope(d, "", 3)))).toBe(false);
});

test("after midnight it is still the night before, until four", () => {
  const night = ["2027-01-05T23:59:00", "2027-01-06T00:10:00", "2027-01-06T03:59:00"];
  expect(night.map((iso) => isPastMidnight(at(iso)))).toEqual([false, true, true]);
  expect(isPastMidnight(at("2027-01-06T04:00:00"))).toBe(false);
  // The same in the nights when the clock changes: in New York, March 14 and November 7.
  const change = ["2027-03-13T23:10:00", "2027-03-14T00:10:00", "2027-11-07T00:30:00"];
  expect(change.map((iso) => isPastMidnight(at(iso)))).toEqual([false, true, true]);
});

test("in the day: what is due, then the lesson, with at most three rows", () => {
  const d = with_(
    onramped("2027-01-01T10:00:00"),
    doneDay("me-1", "2027-01-01T10:30:00"),
    lookBack("2027-01-01"),
    waiting("p", "2027-01-03"),
    patchMain(emptyData(), "settings", { backedUpAt: 1 }, 1),
  );
  expect(kinds(d, "2027-01-03T09:00:00")).toEqual([
    "day",
    "waiting",
    "lesson",
    "yesterday",
    "questions",
  ]);
  // What they said they'd come back to still leads in the evening. Then it's the look-back.
  const evening = ["day", "waiting", "lookBack", "lesson", "yesterday"];
  expect(kinds(d, "2027-01-03T17:00:00")).toEqual(evening);
  expect(kinds(d, "2027-01-04T19:00:00").slice(0, 2)).toEqual(["day", "waiting"]);
  // The lesson is right under it, and never at the end.
  expect(kinds(d, "2027-01-05T19:00:00").slice(0, 4)).toEqual([
    "day",
    "lookBack",
    "lesson",
    "waiting",
  ]);
  // One lesson a day is plenty, and nothing takes its place.
  const read = with_(d, doneDay("me-2", "2027-01-03T08:00:00"), lookBack("2027-01-02"));
  const quiet = with_(read, ...closeLater(read, "home", true, at("2027-01-03T08:30:00")));
  expect(kinds({ ...quiet, pauses: {} }, "2027-01-03T09:00:00")).toEqual(["day", "rest"]);
});

test("the evening ends in rest, with nothing on the list but what they said they'd come back to", () => {
  const d = with_(unsafe(settled(), "exits"), lookBack("2027-01-08"));
  expect(kinds(d, "2027-01-08T19:00:00")).toEqual(["done", "rest"]);
  expect(kinds(with_(d, waiting("p", "2027-01-08")), "2027-01-08T19:00:00")).toEqual([
    "done",
    "rest",
    "waiting",
  ]);
  // Written early: the day is done, and the rest can still be reached.
  expect(kinds(d, "2027-01-08T15:00:00")).toEqual(["done", "rest", "safety"]);
});

test("something left undecided stops leading after a day, stays on Today, and is never pressed", () => {
  const d = with_(settled(), waiting("p", "2027-01-08"));
  expect(kinds(d, "2027-01-08T09:00:00").slice(0, 2)).toEqual(["day", "waiting"]);
  for (const day of ["2027-01-12", "2027-02-20"])
    expect(kinds(with_(d, lookBack("2027-01-11")), `${day}T09:00:00`).slice(1, 3)).toEqual([
      "rest",
      "waiting",
    ]);
});

test("Today never hides what they said they'd come back to: it says how many more there are", () => {
  const box = (id: string) =>
    put("maybeBoxes", {
      ...{ id, ...stamps, label: id, where: "", revisitOn: "2027-01-08", outcome: null },
    } as MaybeBox);
  const plan = { way: "donate", when: "2027-01-07", done: false } as const;
  const d = with_(
    unsafe(settled(), "exits"),
    put("sorts", {
      id: "s",
      ...stamps,
      area: "",
      journalDate: "2027-01-06",
      letGoPlan: plan,
    } as SortSession),
    ...["a", "b"].map((id) => waiting(id, "2027-01-08")),
    ...["c", "d"].map(box),
  );
  const { primary, more, waiting: hidden } = planFor(d, "2027-01-08T18:30:00");
  const all = [primary, ...more, ...hidden].filter((a) => a.kind !== "safety");
  expect([primary, ...more].map((a) => a.kind).slice(0, 2)).toEqual(["safety", "lookBack"]);
  expect([more.length, hidden.length]).toEqual([3, 3]);
  // Each by itself, to be answered by itself.
  expect(all.flatMap((a) => ("id" in a ? [a.id] : [])).sort()).toEqual(["a", "b", "c", "d", "s"]);
});

test("after the last lesson a step in their room leads, with a day off after each", () => {
  const d = with_(settled(), kitchen);
  expect(planFor(d, "2027-01-08T09:00:00").primary).toMatchObject({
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
  expect(kinds(done, "2027-01-09T09:00:00").slice(0, 3)).toEqual(["day", "rest", "yesterday"]);
  expect(kinds(done, "2027-01-11T09:00:00").slice(0, 2)).toEqual(["day", "roomStep"]);
  // A sort in there was too much: a day's rest from that room, and then its steps are back.
  const tooMuch = { id: "s", ...stamps, area: "Under the sink", roomId: "k", letGoPlan: null };
  const stopped = with_(
    d,
    put("sorts", {
      ...tooMuch,
      journalDate: "2027-01-08",
      leaveAlone: "tooMuch",
    } as unknown as SortSession),
  );
  const steps = ["08T20:00:00", "09T09:00:00", "10T09:00:00"].map((time) =>
    kinds(stopped, `2027-01-${time}`).includes("roomStep"),
  );
  expect(steps).toEqual([false, false, true]);
  // While there are lessons, they lead.
  const { course, ...others } = d;
  const { "me-3": _last, ...read } = course;
  expect(kinds({ ...others, course: read }, "2027-01-08T09:00:00")[1]).toBe("lesson");
});

test("words they left half-way lead, last night's first, until they are finished", () => {
  let d = with_(settled(), ...keepDraft(settled(), "lookBack", { "2027-01-08": {} }, 1));
  // Begun this afternoon, still open tomorrow, also after tomorrow's own look-back.
  expect(planFor(d, "2027-01-08T15:00:00").primary).toMatchObject({
    kind: "lookBack",
    started: true,
  });
  expect(planFor(d, "2027-01-09T09:00:00").primary).toMatchObject({
    kind: "yesterday",
    started: true,
  });
  expect(kinds(d, "2027-01-09T20:00:00")).toEqual(["day", "yesterday", "lookBack"]);
  d = with_(d, lookBack("2027-01-09"));
  expect(kinds(d, "2027-01-09T21:00:00")).toEqual(["done", "rest", "yesterday"]);
});

test("a spot they stopped in is offered once, from the next day, and never after it was too much", () => {
  const sort = { id: "s", ...stamps, journalDate: "2027-01-07", area: "Desk", actualSeconds: 600 };
  const stopped = (more: Partial<SortSession> = {}) =>
    with_(settled(), put("sorts", { ...sort, unfinished: true, ...more } as SortSession));
  const row = (d: Data, iso: string) => planFor(d, iso).more.find((a) => a.kind === "place");
  let d = stopped();
  // Never on the day they stopped.
  expect(row(d, "2027-01-07T20:00:00")).toBeUndefined();
  const offered = row(d, "2027-01-08T09:00:00")!;
  expect(offered).toEqual({
    kind: "place",
    sortId: "s",
    running: false,
    area: "Desk",
    room: null,
    minutes: 10,
    route: "/sort?again=s",
  });
  d = with_(d, ...noteShown(d, [offered], at("2027-01-08T09:00:00")));
  expect(row(d, "2027-01-08T20:00:00")).toBeTruthy();
  expect(row(d, "2027-01-09T09:00:00")).toBeUndefined();
  // Nobody was here the next day: it still comes once, for a few days.
  expect(row(stopped(), "2027-01-10T09:00:00")).toBeTruthy();
  expect(row(stopped(), "2027-01-11T09:00:00")).toBeUndefined();

  const away = with_(stopped(), ...putAway(stopped(), offered, at("2027-01-08T09:00:00")));
  expect(row(away, "2027-01-08T09:00:00")).toBeUndefined();
  const back = with_(away, ...undoPutAway(away, offered, stopped(), 9));
  expect(row(back, "2027-01-08T09:00:00")).toBeTruthy();

  // Too much: nothing about sorting on Today, that day or the next days.
  const tooMuch = stopped({ leaveAlone: "tooMuch" });
  for (const day of ["07", "08", "09"]) {
    expect(row(tooMuch, `2027-01-${day}T20:00:00`)).toBeUndefined();
    expect(helps(tooMuch, `2027-01-${day}T20:00:00`)).not.toContain("sort");
  }
  expect(helps(tooMuch, "2027-01-10T20:00:00")).toContain("sort");
});

test("a sort that is running leads, with the time that the sort shows", () => {
  const started = at("2027-01-08T14:00:00");
  const open = {
    area: "Magazines",
    roomId: null,
    trail: ["area", "guess", "sorting"],
    timer: { startedAt: started, counted: 0 },
    earlier: 5 * 60_000,
  };
  const d = with_(
    settled(),
    ...keepDraft(settled(), "sort", open, started),
    waiting("p", "2027-01-08"),
  );
  // Nothing else is on the page, also after the look-back.
  for (const more of [[], [lookBack("2027-01-08", 4)]])
    expect(planFor(with_(d, ...more), "2027-01-08T14:16:00")).toMatchObject({
      more: [],
      waiting: [],
    });
  expect(planFor(d, "2027-01-08T14:16:00").primary).toEqual({
    kind: "place",
    sortId: null,
    running: true,
    minutes: 16,
    area: "Magazines",
    room: null,
    route: "/sort",
  });
  // One door to it.
  expect(helps(d, "2027-01-08T14:16:00")).toEqual(["tempted", "stuck"]);
  // Also on a hard day, and once the day is written: they are in the middle of it.
  for (const rating of [1, 4] as const)
    expect(kinds(with_(d, lookBack("2027-01-08", rating)), "2027-01-08T14:16:00")[1]).toBe("place");
  // Nobody sorts all night. It waits behind "I want to sort a small area", and nothing brings it up.
  expect(kinds(d, "2027-01-09T09:00:00")).not.toContain("place");
  expect(helps(d, "2027-01-09T09:00:00")).toEqual(["tempted", "sort", "stuck"]);
});

test("a hard day is quiet: rest, someone to talk to, and nothing to start", () => {
  const all = with_(unsafe(settled(), "exits"), waiting("p", "2027-01-08"), kitchen);
  const evening = "2027-01-08T20:00:00";
  const hard = (extra: Change) => planFor(with_(all, extra), evening);
  const written = hard(lookBack("2027-01-08", 1));
  expect(written).toMatchObject({ mood: "hard", primary: { kind: "rest" }, more: [] });
  expect(written.helpNow.map((h) => h.kind)).toEqual(["talk", "tempted"]);
  const sort = { id: "s", ...stamps, area: "", journalDate: "2027-01-08", letGoPlan: null };
  for (const how of [{ end: 8 }, { end: null, leaveAlone: "tooMuch" }]) {
    const sorted = hard(put("sorts", { ...sort, ...how } as SortSession));
    expect(sorted.mood).toBe("hard");
    expect(sorted.more.map((a) => a.kind)).toEqual(["lookBack"]);
  }
});

test("someone to talk to stays first for three days after a hard day, until a good one", () => {
  const talkOn = (d: Data) =>
    ["09", "10", "11", "12"].map((day) => helps(d, `2027-01-${day}T09:00:00`).indexOf("talk"));
  const hard = with_(settled(), lookBack("2027-01-08", 1));
  expect(talkOn(hard)).toEqual([0, 0, 0, -1]);
  expect(talkOn(with_(hard, lookBack("2027-01-09", 3)))).toEqual([0, 0, 0, -1]);
  expect(talkOn(with_(hard, lookBack("2027-01-09", 4)))).toEqual([-1, -1, -1, -1]);
  // A day that was a bit hard, or a hard sort: it is there, last, and pushes nothing down.
  const sort = { id: "s", ...stamps, area: "", journalDate: "2027-01-08", letGoPlan: null, end: 8 };
  for (const change of [lookBack("2027-01-08", 2), put("sorts", sort as SortSession)])
    expect(talkOn(with_(settled(), change))).toEqual([3, 3, 3, -1]);
});

test("the day after a hard one asks nothing new about them, and the day after that it may", () => {
  const d = with_(onramped("2027-01-08T10:00:00"), lookBack("2027-01-08", 1));
  const on = (day: string) => {
    const plan = planFor(d, `${day}T10:00:00`);
    return [...plan.more, ...plan.waiting].map((a) => a.kind);
  };
  expect(on("2027-01-09")).not.toContain("questions");
  expect(on("2027-01-10")).toContain("questions");
});

test("a copy is offered after two weeks, for three days a month, and at once after a gap", () => {
  const { settings: _none, ...rest } = settled();
  let d: Data = { ...rest, settings: {} };
  const row = (day: string) => {
    const { primary, more } = planFor(d, `${day}T10:00:00`);
    expect(primary.kind).not.toBe("backup");
    return more.find((a) => a.kind === "backup");
  };
  const here = (day: string) => (d = with_(d, lookBack(day)));
  expect(row("2027-01-09")).toBeUndefined();
  for (let n = 9; n < 15; n++) here(`2027-01-${String(n).padStart(2, "0")}`);
  const shown: string[] = [];
  for (let n = 15; n < 50; n++) {
    const day = addDays("2027-01-01", n);
    const { more } = planFor(d, `${day}T10:00:00`);
    if (more.some((a) => a.kind === "backup")) shown.push(day);
    d = with_(d, ...noteShown(d, more, at(`${day}T10:00:00`)));
    here(day);
  }
  expect(shown).toEqual(["2027-01-16", "2027-01-17", "2027-01-18", "2027-02-15"]);
  // Back after five days away, and everything is still there.
  expect(row("2027-02-20")).toBeUndefined();
  expect(row("2027-02-24")).toMatchObject({ afterGap: true });
  // An X puts it away all the same.
  d = with_(d, ...putAway(d, row("2027-02-24")!, at("2027-02-24T10:00:00")));
  expect(row("2027-02-24")).toBeUndefined();
});

test("a settled habit that got harder is offered again, once, and comes first after a yes", () => {
  const answers = { space: 1, lettingGo: 1, bringingIn: 1, distress: 1, life: 1 };
  const check = (day: string, bringingIn: number) =>
    put("checkIns", {
      ...{ id: day, ...stamps, journalDate: day, note: "" },
      answers: { ...answers, bringingIn },
    } as Collections["checkIns"]);
  const d = with_(
    settled(),
    patchMain(settled(), "profile", { settled: ["pause"] }, 1),
    check("2027-01-07", 1),
    check("2027-02-04", 3),
  );
  const offer = { kind: "again", habit: "pause" } as const;
  const asked = (data: Data, day: string) =>
    [planFor(data, `${day}T10:00:00`)].flatMap((p) => [p.primary, ...p.more]);
  expect(asked(d, "2027-02-05")).toContainEqual({ kind: "offer", route: null, offer });
  const now = at("2027-02-05T10:00:00");
  const yes = with_(d, ...answerOffer(d, offer, true, now));
  expect(yes.profile["main"]).toMatchObject({ settled: [] });
  expect(yes.profile["main"]!.roadmap[0]).toBe("pause");
  const no = with_(d, ...answerOffer(d, offer, false, now));
  expect(no.profile["main"]).toMatchObject({ settled: ["pause"] });
  for (const day of ["2027-02-05", "2027-02-20"]) {
    expect(habitToTakeUp(no, day)).toBeNull();
    expect(asked(no, day)).not.toContainEqual({ kind: "offer", route: null, offer });
  }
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
  const asked = planFor(d, "2027-01-09T09:00:00").more;
  expect(asked).toContainEqual({ kind: "endedUp", route: null, pauseId: "saw", item: "Table saw" });
  d = with_(d, ...sayWhereItIs(d, "saw", "notYet", at("2027-01-09T09:05:00")));
  expect(kinds(d, "2027-01-20T09:00:00")).not.toContain("endedUp");
  expect(sayWhereItIs(d, "saw", "notYet", 5)).toEqual([]);
  d = with_(d, ...unsayWhereItIs(d, "saw", at("2027-01-09T09:06:00")));
  expect(kinds(d, "2027-01-09T09:07:00")).toContain("endedUp");
});

test("one that is still in the mail is asked about again, and one that goes back gets a day", () => {
  const took = put("pauses", {
    id: "coat",
    ...stamps,
    journalDate: "2027-01-05",
    item: "Red coat",
    place: "online",
    outcome: "took",
    waitResult: null,
    answers: { whereLive: "no" },
  } as PauseRecord);
  let d = with_(settled(), took);
  const asked = () => planFor(d, "2027-01-09T09:00:00").more.find((a) => a.kind === "endedUp");
  expect(asked()).toMatchObject({ pauseId: "coat", byMail: true });
  const now = at("2027-01-09T09:05:00");
  const later = with_(d, ...askWhereTomorrow(d, "coat", now));
  expect(kinds(later, "2027-01-09T21:00:00")).not.toContain("endedUp");
  expect(kinds(later, "2027-01-10T09:00:00")).toContain("endedUp");
  const waits = with_(d, ...notHereYet(d, "coat", now));
  expect(kinds(waits, "2027-01-15T09:00:00")).not.toContain("endedUp");
  expect(kinds(waits, "2027-01-16T09:00:00")).toContain("endedUp");
  expect(
    kinds(with_(waits, ...unsayWhereItIs(waits, "coat", now)), "2027-01-09T09:07:00"),
  ).toContain("endedUp");

  d = with_(d, ...sayWhereItIs(d, "coat", "sendingBack", now));
  expect(stillLeaving(d)).toMatchObject([
    { from: "pause", id: "coat", what: "Red coat", plan: { way: "return", when: "2027-01-16" } },
  ]);
  expect(kinds(d, "2027-01-20T09:00:00")).not.toContain("endedUp");
  d = with_(d, ...unsayWhereItIs(d, "coat", now));
  expect(stillLeaving(d)).toEqual([]);
  expect(asked()).toBeDefined();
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
  expect(kinds(d, "2027-01-10T19:00:00")).toEqual(["day", "lookBack", "yesterday"]);
  expect(kinds(d, "2027-01-20T09:00:00")).toEqual(["again", "rest"]);
});

test("whoever leaves yesterday alone twice isn't asked again, and the X on tonight covers it", () => {
  let d = with_(settled(), lookBack("2027-01-08"));
  const on = (iso: string, data = d) => kinds(data, iso).includes("yesterday");
  const show = (day: string) => {
    const now = `${day}T09:00:00`;
    d = with_(d, ...noteShown(d, planFor(d, now).more, at(now)));
  };
  const evening = at("2027-01-09T19:00:00");
  const away = with_(d, ...putAway(d, planFor(d, "2027-01-09T19:00:00").primary, evening));
  expect([on("2027-01-10T09:00:00"), on("2027-01-10T09:00:00", away)]).toEqual([true, false]);
  show("2027-01-10");
  d = with_(d, lookBack("2027-01-11"));
  show("2027-01-13");
  d = with_(d, lookBack("2027-01-14"));
  expect(on("2027-01-16T09:00:00")).toBe(false);
  // Words they had begun are always held out.
  const begun = with_(d, ...keepDraft(d, "lookBack", { "2027-01-15": {} }, 1));
  expect(on("2027-01-16T20:00:00", begun)).toBe(true);
  // They wrote about a day that was over: it is of use to them, so it is there again.
  const { value } = lookBack("2027-01-12");
  const written = { ...(value as Reflection), createdAt: at("2027-01-13T10:00:00") };
  expect(on("2027-01-16T09:00:00", with_(d, put("reflections", written)))).toBe(true);
});

test("a fresh greeting is for days away with nothing due, and anything they did counts", () => {
  const mood = (d: Data) => planFor(d, "2027-01-20T09:00:00").mood;
  expect(mood(settled())).toBe("again");
  for (const due of [
    unsafe(settled(), "bed"),
    with_(settled(), waiting("p", "2027-01-19")),
    with_(settled(), ...saveLetter(settled(), { from: "court", day: null }, 1)),
  ])
    expect(mood(due)).toBe("day");
  const lately = at("2027-01-17T10:00:00");
  const step = with_(settled(), ...doSafetyStep(settled(), "stove", "Clear it", lately));
  const room = { ...(kitchen.value as Collections["rooms"]), steps: [], createdAt: lately };
  for (const did of [step, with_(settled(), put("rooms", room))]) expect(mood(did)).toBe("day");
});

test("what tempts them most is on Today for one day, with the rule, and only one is ever offered", () => {
  const online = ["04", "05", "06"].map((day) =>
    put("pauses", {
      id: day,
      ...stamps,
      createdAt: at(`2027-01-${day}T12:00:00`),
      updatedAt: at(`2027-01-${day}T12:00:00`),
      journalDate: `2027-01-${day}`,
      item: "Coat",
      place: "online",
      outcome: "left",
    } as PauseRecord),
  );
  const d = with_(settled(), ...online);
  const row = (data: Data, day: string) =>
    todayPlan(data, at(`${day}T09:00:00`), days, { ruleIdeas: () => ["A rule"] }).more.find(
      (a) => a.kind === "pattern",
    );
  const shown = row(d, "2027-01-08");
  const show = shown?.kind === "pattern" ? shown.show : [];
  expect(show[0]).toMatchObject({ code: "place", place: "online" });
  expect(planFor(d, "2027-01-08T09:00:00").more).not.toContainEqual(shown);
  const seen = with_(d, ...noteWorthKnowing(d, show, at("2027-01-08T09:00:00")));
  expect([!!row(seen, "2027-01-08"), !!row(seen, "2027-01-09")]).toEqual([true, false]);
  expect([ruleToOffer(d, "06"), ruleToOffer(seen, "06")]).toEqual(["online", null]);
  expect(row(with_(d, ...markRuleOffered(d, "online", 1)), "2027-01-08")).toBeUndefined();
  // With the rule made, what is left of it doesn't take its place.
  const rule = { id: "r", kind: "rule", text: "A rule", about: ruleAbout(show[0]!)! } as const;
  const ruled = with_(seen, ...addOwnWords(seen, rule, at("2027-01-08T09:01:00")));
  expect(show.length).toBe(2);
  expect(row(ruled, "2027-01-08")).toBeUndefined();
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

test("a let-go pile leads Today from the morning of its day, by the words they gave it", () => {
  const plan = { way: "donate", when: "2027-01-08", done: false } as const;
  const sort = { ...stamps, journalDate: "2027-01-07", area: "Hall shelf", letGoPlan: plan };
  const box = { id: "b", ...stamps, label: "Cables", outcome: "letGo", letGoPlan: plan };
  const d = with_(
    settled(),
    put("sorts", { id: "s", ...sort, letGoWhat: "Old towels" } as SortSession),
    put("maybeBoxes", box as MaybeBox),
  );
  // From the morning of its day it goes out, and in the evening each is asked about.
  const morning = todayPlan(d, at("2027-01-08T07:00:00"), days);
  expect(morning.primary).toMatchObject({ kind: "goingOut", it: { id: "s", what: "Old towels" } });
  expect(morning.more[0]).toMatchObject({ kind: "goingOut", it: { id: "b", name: "Cables" } });
  expect(kinds(d, "2027-01-08T09:00:00")).not.toContain("letGo");
  expect(kinds(d, "2027-01-08T19:00:00")).toContain("letGo");
  expect(kinds(d, "2027-01-08T19:00:00")).not.toContain("goingOut");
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
  expect(JSON.stringify(todayPlan(quiet, at("2027-01-08T07:00:00"), days))).not.toMatch(
    /towels|shelf|Cables/,
  );
  expect(todayPlan(quiet, at("2027-01-09T09:00:00"), days).primary).toMatchObject({
    what: null,
    item: null,
  });
});

test("the last day something can go back leads, before what can wait", () => {
  const [last, plan] = ["2027-01-14", { way: "donate", when: "2027-01-14", done: false } as const];
  const sort = { ...stamps, journalDate: "2027-01-08", area: "", letGoPlan: plan };
  const boots = { ...plan, way: "return", when: "2027-01-10", backBy: last } as const;
  const d = with_(
    settled(),
    put("sorts", { id: "lamp", ...sort, letGoWhat: "Lamp" } as SortSession),
    put("sorts", { id: "boots", ...sort, letGoWhat: "Boots", letGoPlan: boots } as SortSession),
  );
  const lead = (time: string) => todayPlan(d, at(time), days).primary;
  const asked = { kind: "letGo", id: "boots", plan: boots };
  for (const time of [`${last}T09:00:00`, `${last}T23:30:00`, "2027-01-15T03:30:00"])
    expect(lead(time)).toMatchObject(asked);
  // With somebody coming back and a step at home there are more rows than fit. This one is there.
  let full = unsafe(d, "paths");
  const letter = { from: "landlord", day: "2027-01-12" } as const;
  full = with_(full, ...saveLetter(full, letter, at("2027-01-08T09:00:00")));
  full = with_(full, ...sayHowItWent(full, "back", at("2027-01-13T09:00:00")));
  for (const time of [`${last}T10:00:00`, `${last}T20:00:00`]) {
    const { primary, more } = todayPlan(full, at(time), days);
    expect([primary, ...more]).toContainEqual(expect.objectContaining(asked));
  }
  // Then it is one of those that are still at home, and the fact comes with it.
  const next = todayPlan(d, at("2027-01-15T09:00:00"), days);
  expect([next.primary, ...next.more]).toContainEqual(expect.objectContaining(asked));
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
  const door = { kind: "waiting", route: null, id: "p" };
  const noSpot = { answers: { whereLive: "no" }, place: "shop" } as const;
  expect(said(noSpot)).toEqual({ ...door, item: "Blue lamp", noSpot: true });
  expect(said({ place: "curbside" })).toEqual({ ...door, item: "Blue lamp", mayBeGone: true });
  expect(said({ price: 89 })).toEqual({ ...door, item: "Blue lamp", price: 89 });
  // Without a name it goes by where it was and the day, except on a screen others may see.
  const seenOn = "2027-01-01";
  expect(said({ ...noSpot, item: "" })).toEqual({
    ...door,
    item: null,
    place: "shop",
    seenOn,
    noSpot: true,
  });
  expect(said({ item: "", place: "other", placeSkipped: true })).toEqual({
    ...door,
    item: null,
    seenOn,
    mayBeGone: true,
  });
  expect(said({ item: "", place: "shop", price: 89 }, true)).toEqual({ ...door, item: null });
  // The note they wrote for this day, and that they'd have to borrow. Not where others may read it.
  const own = {
    place: "shop",
    messageToSelf: " there WILL be another sale ",
    answers: { canPay: "no" },
  } as const;
  expect(said(own)).toEqual({
    ...door,
    item: "Blue lamp",
    note: "there WILL be another sale",
    cantPay: true,
  });
  expect(said(own, true)).toEqual({ ...door, item: null });
  expect(said({ place: "shop", answers: { canPay: "yes" } })).toEqual({
    ...door,
    item: "Blue lamp",
  });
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
  // "Not now" is an answer.
  const offer = { kind: "room", id: "r", name: "Kitchen" } as const;
  const now = at("2027-01-08T10:00:00");
  expect(asks(with_(start, ...answerOffer(start, offer, false, now)), "2027-01-08")).toBeNull();
  // Said with one tap, a week until the next time. Taken back, it is asked again.
  const rated = with_(start, ...rateOnToday(start, "r", 3, now));
  expect(ratingsOf(rated, "r").at(-1)?.use).toBe(3);
  expect([asks(rated, "2027-01-08"), asks(rated, "2027-01-15")]).toEqual([null, "r"]);
  const back = with_(rated, ...unrateOnToday(rated, "r", start, now));
  expect([ratingsOf(back, "r"), asks(back, "2027-01-08")]).toEqual([[], "r"]);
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
