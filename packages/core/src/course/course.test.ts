import { applyChanges, emptyData, patchMain, profileOf, put, safetyOf, settingsOf } from "../data";
import { newPauseDraft, savePause } from "../pause";
import type { Trail } from "../pause/trail";
import { blankDay } from "../reflect";
import { activeRooms, addRoom, addStep, roomInFocus } from "../rooms";
import { answerSafety, saveLetter } from "../safety";
import { newSortDraft, saveSort, sortStop } from "../sort";
import type { SortStep } from "../sort";
import { putAway, undoPutAway } from "../today";
import type { TodayAction } from "../today";
import type { Data, HabitKey, Place, Profile, Reflection, Route } from "../types";
import {
  chosenBeliefs,
  courseOrder,
  currentLesson,
  dayStatus,
  finishDay,
  nextLesson,
  noteLessonShown,
  saveCard,
} from ".";
import type { Lesson } from ".";

const at = (iso: string) => new Date(iso).getTime();

const lesson = (
  number: number,
  habit: HabitKey | null,
  blocks: Lesson["cards"][0]["blocks"] = [],
) =>
  ({
    id: `me-${number}`,
    audience: "me",
    number,
    habit,
    cards: [
      { id: "a", blocks },
      { id: "b", blocks: [] },
      { id: "c", blocks: [] },
    ],
  }) satisfies Lesson;

const days: Lesson[] = [
  lesson(1, "reflect"),
  lesson(2, null),
  lesson(3, null),
  lesson(4, "pause"),
  lesson(5, "sort"),
  lesson(6, "sort"),
  { ...lesson(1, null), id: "supporter-1", audience: "supporter" },
];
const TODAY = "2027-03-01";
const ids = (d: Data) => courseOrder(d, days, "me", TODAY).map((x) => x.number);
const withRoadmap = (d: Data, roadmap: HabitKey[]) =>
  applyChanges(d, [patchMain(d, "profile", { roadmap }, 1)]);
const finish = (d: Data, n: number, iso: string) =>
  applyChanges(d, finishDay(d, days[n - 1]!, {}, at(iso)));

const withProfile = (d: Data, patch: Partial<Profile>) =>
  applyChanges(d, [patchMain(d, "profile", patch, 1)]);
const STREET: Partial<Profile> = { roadmap: ["reflect", "pause", "sort"], acquires: ["found"] };

test("the lesson of the habit they put first is first, then lesson 1, and the rest as numbered", () => {
  expect(ids(emptyData())).toEqual([1, 2, 3, 4, 5, 6]);
  expect(ids(withRoadmap(emptyData(), ["sort"]))).toEqual([5, 1, 2, 3, 4, 6]);
  expect(ids(withRoadmap(emptyData(), ["reflect"]))).toEqual([1, 2, 3, 4, 5, 6]);
  const settled = withProfile(emptyData(), { roadmap: ["pause", "sort"], settled: ["pause"] });
  expect(ids(settled)).toEqual([5, 1, 2, 3, 4, 6]);
  expect(courseOrder(emptyData(), days, "supporter", TODAY).map((d) => d.id)).toEqual([
    "supporter-1",
  ]);
});

test("things that come in free or found bring that lesson forward, and buying doesn't", () => {
  expect(ids(withProfile(emptyData(), STREET))).toEqual([1, 4, 2, 3, 5, 6]);
  expect(ids(withProfile(emptyData(), { ...STREET, acquires: ["bought"] }))).toEqual([
    1, 2, 3, 4, 5, 6,
  ]);
  // It never goes before the habit they put first.
  expect(ids(withProfile(emptyData(), { ...STREET, roadmap: ["sort"] }))).toEqual([
    5, 1, 4, 2, 3, 6,
  ]);
});

test("with a letter and something at home that isn't right, the lesson is Safe at home", () => {
  const all = [...days, lesson(7, "safe")];
  const next = (d: Data) => nextLesson(d, all, "me", TODAY)?.day.number;
  const withLetter = (d: Data) =>
    applyChanges(d, saveLetter(d, { from: "landlord", day: "2027-03-09" }, 1));
  const said = (d: Data, answer: "ok" | "problem") =>
    applyChanges(d, answerSafety(d, "stove", answer, 2));
  const roadmap = withRoadmap(emptyData(), ["pause"]);
  // The letter alone has its own page, and an open step without a letter its own card.
  expect(next(withLetter(roadmap))).toBe(4);
  expect(next(said(roadmap, "problem"))).toBe(4);
  const both = said(withLetter(roadmap), "problem");
  expect(next(both)).toBe(7);
  expect(next(said(both, "ok"))).toBe(4);
  const read = finishDay(both, all.at(-1)!, {}, at("2027-02-20T09:00:00"));
  expect(next(applyChanges(both, read))).toBe(4);
});

test("a roadmap that changes later moves what is ahead, not what is done", () => {
  let d = withRoadmap(emptyData(), ["pause"]);
  d = finish(d, 1, "2027-01-05T09:00:00");
  d = finish(d, 2, "2027-01-06T09:00:00");
  d = finish(d, 4, "2027-01-07T09:00:00");
  expect(ids(withRoadmap(d, ["sort"]))).toEqual([1, 2, 4, 5, 3, 6]);
});

test("it says why a lesson is suggested", () => {
  const why = (d: Data) => nextLesson(d, days, "me", TODAY)?.reason;
  const first = finish(emptyData(), 1, "2027-01-05T09:00:00");
  expect(why(emptyData())).toEqual({ kind: "next" });
  expect(why(withProfile(first, STREET))).toEqual({ kind: "comesIn" });
  expect(why(withRoadmap(first, ["sort"]))).toEqual({ kind: "next" });
  const said = withProfile(first, { roadmap: ["pause"], answers: { incoming: "often" } });
  expect(why(said)).toEqual({ kind: "habit", said: "incoming" });
});

/** Evenings they looked back on, with what came in on the first of them. */
const evenings = (d: Data, count: number, cameIn: Reflection["cameIn"] = []) =>
  applyChanges(
    d,
    Array.from({ length: count }, (_, i) => {
      const id = `2027-01-0${i + 1}`;
      const stamps = { id, createdAt: 1, updatedAt: 1 };
      return put("reflections", { ...blankDay(id), ...stamps, cameIn: i ? [] : cameIn });
    }),
  );
const thing = (id: string, route: Route, pauseId: string | null = null) => ({
  id,
  what: "",
  route,
  pauseId,
});

test("after three evenings of looking back, the lesson about it isn't put forward, and stays open", () => {
  const next = (d: Data) => nextLesson(d, days, "me", TODAY)?.day.number;
  expect(next(evenings(emptyData(), 2))).toBe(1);
  let d = evenings(emptyData(), 3);
  expect(ids(d)).toEqual([2, 3, 4, 5, 6, 1]);
  expect(dayStatus(d, days, "me", "me-1", TODAY)).toBe("known");
  // The same for one they had stopped in.
  d = applyChanges(d, saveCard(d, days[0]!, 1, {}, 5));
  expect(next(d)).toBe(2);
  // With the others read there is nothing left to put forward. Reading it is still up to them.
  for (const n of [2, 3, 4, 5, 6]) d = finish(d, n, `2027-02-0${n}T09:00:00`);
  expect(next(d)).toBeUndefined();
  d = finish(d, 1, "2027-02-08T09:00:00");
  expect(dayStatus(d, days, "me", "me-1", TODAY)).toBe("done");
});

test("two things that were free or found bring the lesson about it next, and it says so", () => {
  const next = (d: Data) => nextLesson(finish(d, 1, "2027-01-02T09:00:00"), days, "me", TODAY);
  const free = [thing("a", "free"), thing("b", "found")];
  expect(next(evenings(emptyData(), 1, free))).toMatchObject({
    day: { id: "me-4" },
    reason: { kind: "freeThings" },
  });
  expect(next(evenings(emptyData(), 1, free.slice(1)))?.day.id).toBe("me-2");
  // Not before the first lesson, or the one of the habit they put first.
  const early = evenings(emptyData(), 1, free);
  expect(ids(early).slice(0, 2)).toEqual([1, 4]);
  expect(ids(withRoadmap(early, ["sort"])).slice(0, 3)).toEqual([5, 1, 4]);
  const bought = [thing("a", "bought"), thing("b", "gift"), thing("c", "free")];
  expect(next(evenings(emptyData(), 1, bought))?.day.id).toBe("me-2");

  // One that tempted them and then came home is one thing, and left alone it counts too.
  const pause = (d: Data, id: string, place: Place) => {
    const draft = newPauseDraft(5, id, { place, item: id });
    return applyChanges(d, savePause(d, { ...draft, id, outcome: "left" }, 5));
  };
  const sofa = pause(emptyData(), "sofa", "post");
  expect(next(evenings(sofa, 1, [thing("a", "free", "sofa")]))?.day.id).toBe("me-2");
  expect(next(pause(sofa, "chair", "curbside"))?.day.id).toBe("me-4");
  expect(next(pause(sofa, "coat", "shop"))?.day.id).toBe("me-2");
});

test("after a sort that was too much, the lesson about sorting waits a few days", () => {
  let d = finish(withRoadmap(emptyData(), ["sort"]), 1, "2027-01-04T09:00:00");
  const next = (date: string) => nextLesson(d, days, "me", date)?.day.number;
  expect(next("2027-01-05")).toBe(5);
  const now = at("2027-01-05T10:00:00");
  const sorting = {
    ...newSortDraft(d, now, "s"),
    trail: ["area", "guess", "sorting"] as Trail<SortStep>,
  };
  d = applyChanges(d, saveSort(d, sortStop(sorting, now), now));
  expect(next("2027-01-05")).toBe(2);
  expect(next("2027-01-07")).toBe(2);
  expect(next("2027-01-08")).toBe(5);
  // With no other left, nothing is put forward for as long.
  for (const n of [2, 3, 4, 6]) d = finish(d, n, "2027-01-04T10:00:00");
  expect(currentLesson(d, days, "me", "2027-01-06")).toBeNull();
  expect(currentLesson(d, days, "me", "2027-01-08")?.day.number).toBe(5);
});

describe("a lesson nobody opens", () => {
  const on = (d: Data, date: string) => currentLesson(d, days, "me", date)?.day.number ?? null;
  /** Opens the app on this day, sees what is put forward, and does nothing with it. */
  const see = (d: Data, date: string) => {
    const lesson = currentLesson(d, days, "me", date);
    const now = at(`${date}T09:00:00`);
    const seen = lesson ? applyChanges(d, noteLessonShown(d, lesson.day.id, now)) : d;
    // Looking twice is one day, and it stays the same one until tomorrow.
    if (lesson) expect(noteLessonShown(seen, lesson.day.id, now + 1)).toEqual([]);
    expect(on(seen, date)).toBe(lesson?.day.number ?? null);
    return seen;
  };
  const january = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => `2027-01-${String(from + i).padStart(2, "0")}`);
  const offers = (d: Data, dates: string[]) => {
    const seen: (number | null)[] = [];
    for (const date of dates) {
      seen.push(on(d, date));
      d = see(d, date);
    }
    return { d, seen };
  };

  test("makes way after three days, and comes round again once the others have had theirs", () => {
    const { seen, d } = offers(emptyData(), january(1, 7));
    expect(seen).toEqual([1, 1, 1, 2, 2, 2, 3]);
    expect(ids(d).slice(0, 2)).toEqual([3, 4]);
    // Days away are not days it was seen.
    expect(offers(emptyData(), ["2027-01-01", "2027-01-20", "2027-02-20"]).seen).toEqual([1, 1, 1]);
    expect(offers(emptyData(), january(1, 19)).seen.slice(-2)).toEqual([6, 1]);
  });

  test("stays when it is the one of the habit they put first, until they put it away", () => {
    const pause = withRoadmap(emptyData(), ["pause"]);
    const { seen, d } = offers(pause, january(1, 14));
    expect(seen).toEqual(Array(14).fill(4));
    const now = at("2027-01-14T10:00:00");
    const lead: TodayAction = {
      kind: "lesson",
      route: "/course/me-4",
      dayId: "me-4",
      started: false,
      reason: { kind: "next" },
    };
    const away = applyChanges(d, putAway(d, lead, now));
    expect(on(away, "2027-01-15")).toBe(1);
    expect(ids(away)).toEqual([1, 2, 3, 5, 6, 4]);
    expect(on(applyChanges(away, undoPutAway(away, lead, d, now)), "2027-01-15")).toBe(4);
    // Opened and left, it is one like the others: where they stopped, for three days.
    const open = applyChanges(d, saveCard(d, days[3]!, 1, {}, now));
    expect(offers(open, january(14, 18)).seen).toEqual([4, 4, 4, 4, 1]);
  });

  test("starts anew once they have opened it", () => {
    let { d } = offers(emptyData(), january(1, 3));
    d = applyChanges(d, saveCard(d, days[0]!, 1, {}, at("2027-01-03T20:00:00")));
    const { seen } = offers(d, january(4, 7));
    expect(seen).toEqual([1, 1, 1, 2]);
  });

  test("is left alone for a week when it is the last one", () => {
    let d = emptyData();
    for (const n of [1, 2, 3, 4, 5]) d = finish(d, n, `2027-01-0${n}T09:00:00`);
    const { seen } = offers(d, january(6, 16));
    expect(seen).toEqual([6, 6, 6, ...Array<null>(6).fill(null), 6, 6]);
  });
});

test("one lesson a day is suggested, and a gap changes nothing", () => {
  const status = (d: Data, id: string, today: string) => dayStatus(d, days, "me", id, today);
  let d = emptyData();
  expect(status(d, "me-1", "2027-01-05")).toBe("open");
  expect(status(d, "me-2", "2027-01-05")).toBe("later");
  d = applyChanges(d, saveCard(d, days[0]!, 1, {}, at("2027-01-05T20:00:00")));
  expect(status(d, "me-1", "2027-01-05")).toBe("inProgress");
  // Finished at 1 am: still the evening of the 5th, so the next one is for after 4 am.
  d = finish(d, 1, "2027-01-06T01:00:00");
  expect(status(d, "me-1", "2027-01-05")).toBe("done");
  expect(status(d, "me-2", "2027-01-05")).toBe("tomorrow");
  expect(currentLesson(d, days, "me", "2027-01-05")).toBeNull();
  expect(status(d, "me-2", "2027-01-06")).toBe("open");
  expect(currentLesson(d, days, "me", "2027-03-01")).toMatchObject({
    day: { id: "me-2" },
    status: "open",
  });
  expect(status(d, "me-3", "2027-03-01")).toBe("later");
});

test("a lesson read early is where they stopped, until they finish another", () => {
  let d = finish(emptyData(), 1, "2027-01-05T09:00:00");
  d = applyChanges(d, saveCard(d, days[5]!, 1, {}, at("2027-01-05T09:30:00")));
  // Today's was done already, but this one they opened by themselves.
  expect(currentLesson(d, days, "me", "2027-01-05")).toMatchObject({
    day: { id: "me-6" },
    status: "inProgress",
    reason: { kind: "started" },
  });
  d = finish(d, 2, "2027-01-06T09:00:00");
  expect(currentLesson(d, days, "me", "2027-01-06")).toBeNull();
  expect(currentLesson(d, days, "me", "2027-01-07")?.day.id).toBe("me-3");
  expect(dayStatus(d, days, "me", "me-6", "2027-01-07")).toBe("inProgress");
  // Every lesson can be read, in any order, and each is finished once.
  for (const n of [6, 5, 4, 3]) d = finish(d, n, `2027-01-08T09:0${9 - n}:00`);
  expect(nextLesson(d, days, "me", TODAY)).toBeNull();
});

test("going back keeps the furthest card, and finishing twice keeps the first date", () => {
  let d = applyChanges(emptyData(), saveCard(emptyData(), days[0]!, 2, { q: "x" }, 10));
  d = applyChanges(d, saveCard(d, days[0]!, 0, { r: 3 }, 20));
  expect(d.course["me-1"]).toMatchObject({ cardIndex: 0, furthest: 2, answers: { q: "x", r: 3 } });
  d = applyChanges(d, finishDay(d, days[0]!, {}, 30));
  d = applyChanges(d, finishDay(d, days[0]!, {}, 40));
  expect(d.course["me-1"]).toMatchObject({ cardIndex: 0, furthest: 2, completedAt: 30 });
});

describe("answers copied to the rest of the app", () => {
  const day = lesson(2, null, [
    {
      type: "pick",
      id: "values",
      savesTo: "profile.values",
      options: [
        { value: "cook", label: "Cook a real meal" },
        { value: "guest", label: "Have someone over" },
      ],
    },
    { type: "pick", id: "routes", savesTo: "profile.acquires" },
    { type: "pick", id: "kinds", savesTo: "beliefs" },
    { type: "write", id: "why", savesTo: "profile.why" },
    { type: "write", id: "rule", savesTo: "ownWords.rule" },
    {
      type: "pick",
      id: "room",
      savesTo: "profile.firstRoom",
      options: ["kitchen", "bedroom", "bathroom", "garage"].map((value) => ({
        value,
        label: `The ${value}`,
      })),
    },
    { type: "write", id: "purpose", savesTo: "room.purpose" },
    { type: "pick", id: "path", savesTo: "safety.paths" },
    { type: "pick", id: "when", savesTo: "reminder.time" },
  ]);
  const save = (d: Data, answers: Parameters<typeof saveCard>[3], now = 50) =>
    applyChanges(d, saveCard(d, day, 0, answers, now));

  test("values are added as words, and their own stay", () => {
    let d = applyChanges(emptyData(), [
      patchMain(emptyData(), "profile", { values: ["Play the piano", "Cook a real meal"] }, 1),
    ]);
    d = save(d, { values: ["guest"] });
    expect(profileOf(d).values).toEqual(["Play the piano", "Have someone over"]);
  });

  test("one card can save several, and unknown codes are left out", () => {
    const d = save(emptyData(), { routes: ["free", "stolen"], kinds: ["memory", "x"] });
    expect(profileOf(d).acquires).toEqual(["free"]);
    expect(chosenBeliefs(d)).toEqual(["memory"]);
  });

  test("a box left alone never wipes their why, and clearing it does, wherever it came from", () => {
    const d = applyChanges(emptyData(), [
      patchMain(emptyData(), "profile", { why: "My sister to stay" }, 1),
    ]);
    expect(profileOf(save(d, {})).why).toBe("My sister to stay");
    expect(profileOf(save(d, { why: " Room to paint " })).why).toBe("Room to paint");
    const cleared = save(d, { why: "" });
    expect(profileOf(cleared).why).toBe("");
    // Written again somewhere else, and cleared here a second time.
    const again = applyChanges(cleared, [patchMain(cleared, "profile", { why: "To paint" }, 60)]);
    expect(profileOf(save(again, { why: "" })).why).toBe("");
  });

  describe("the room to start with", () => {
    const room = (id: string, kind: "kitchen" | "bedroom", now: number) => (d: Data) =>
      applyChanges(d, addRoom(d, { id, kind, name: id, purpose: "" }, now));
    const both = room("b", "bedroom", 2)(room("a", "kitchen", 1)(emptyData()));
    const names = (d: Data) => activeRooms(d).map((r) => r.name);

    test("is one they have, by its kind or as itself", () => {
      expect(roomInFocus(both)?.id).toBe("a");
      expect(roomInFocus(save(both, { room: "bedroom" }))?.id).toBe("b");
      expect(roomInFocus(save(both, { room: "b" }))?.id).toBe("b");
      for (const other of ["unsure", ""])
        expect(roomInFocus(save(save(both, { room: "b" }), { room: other }))?.id).toBe("b");
    });

    test("is added when they have none like it, once however often they change their mind", () => {
      let d = save(both, { room: "garage" });
      expect(roomInFocus(d)).toMatchObject({ kind: "garage", name: "The garage" });
      d = save(d, { room: "bathroom" });
      expect(names(d)).toEqual(["a", "b", "The bathroom"]);
      expect(names(save(d, { room: "bathroom" }))).toEqual(["a", "b", "The bathroom"]);
      expect(names(save(d, { room: "kitchen" }))).toEqual(["a", "b"]);
      expect(names(save(d, { room: "unsure" }))).toEqual(["a", "b"]);
    });

    test("stays once they have done something with it", () => {
      let d = save(emptyData(), { room: "garage", purpose: "Use the workbench" });
      expect(roomInFocus(d)?.purpose).toBe("Use the workbench");
      const step = { id: "s", text: "One shelf", safety: false };
      d = applyChanges(d, addStep(d, roomInFocus(d)!.id, step, 60));
      d = save(d, { room: "bathroom" }, 70);
      expect(names(d)).toEqual(["The garage", "The bathroom"]);
      expect(roomInFocus(d)?.kind).toBe("bathroom");
    });
  });

  test("what they say about the path is the answer on the safety list, and the last one counts", () => {
    const paths = (d: Data) => safetyOf(d).answers.paths;
    expect(paths(save(emptyData(), { path: "tight" }))).toBe("problem");
    expect(paths(save(emptyData(), { path: "private" }))).toBeUndefined();
    const d = save(emptyData(), { path: "blocked" });
    expect(paths(d)).toBe("problem");
    expect(paths(save(d, { path: "private" }, 55))).toBe("problem");
    const clear = save(d, { path: "clear" }, 60);
    expect(safetyOf(clear)).toMatchObject({ answers: { paths: "ok" }, fixedAt: { paths: 60 } });
    // Going on with the answer as it was changes nothing.
    expect(safetyOf(save(clear, { path: "clear" }, 70)).fixedAt.paths).toBe(60);
  });

  test("when they could look back sets the time a reminder starts from, not one that is on", () => {
    const d = save(emptyData(), { when: "bed" });
    expect(settingsOf(d).reminder).toMatchObject({ on: false, time: "22:00" });
    expect(settingsOf(save(d, { when: "see" })).reminder.time).toBe("22:00");
    const reminder = { ...settingsOf(d).reminder, on: true, time: "18:30" };
    const on = applyChanges(d, [patchMain(d, "settings", { reminder }, 60)]);
    expect(settingsOf(save(on, { when: "tv" })).reminder).toEqual(reminder);
  });

  test("own words are one record per question: written, edited, removed", () => {
    let d = save(emptyData(), { rule: "One in, one out" }, 50);
    d = save(d, { rule: "Sleep on it" }, 60);
    expect(Object.values(d.ownWords)).toEqual([
      expect.objectContaining({ kind: "rule", text: "Sleep on it", createdAt: 50, updatedAt: 60 }),
    ]);
    expect(save(d, { rule: " " }).ownWords).toEqual({});
  });

  test("finishing a day later does not bring back an old answer", () => {
    let d = save(emptyData(), { why: "Room to paint" });
    d = applyChanges(d, [patchMain(d, "profile", { why: "Newer words" }, 60)]);
    d = applyChanges(d, finishDay(d, day, {}, 70));
    expect(profileOf(d).why).toBe("Newer words");
    // What they type there now counts, the old words too.
    expect(profileOf(save(d, { why: "Room to paint" }, 80)).why).toBe("Room to paint");
  });
});
