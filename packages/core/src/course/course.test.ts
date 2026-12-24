import { applyChanges, emptyData, patchMain, profileOf, put, safetyOf, settingsOf } from "../data";
import { activeRooms, addRoom, addStep, roomInFocus } from "../rooms";
import type { Data, HabitKey, PauseRecord, Profile, Reflection, Route } from "../types";
import {
  chosenBeliefs,
  courseOrder,
  currentLesson,
  dayStatus,
  finishDay,
  nextLesson,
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
const ids = (d: Data) => courseOrder(d, days, "me").map((x) => x.number);
const withRoadmap = (d: Data, roadmap: HabitKey[]) =>
  applyChanges(d, [patchMain(d, "profile", { roadmap }, 1)]);
const finish = (d: Data, n: number, iso: string) =>
  applyChanges(d, finishDay(d, days[n - 1]!, {}, at(iso)));

const withProfile = (d: Data, patch: Partial<Profile>) =>
  applyChanges(d, [patchMain(d, "profile", patch, 1)]);
const STREET: Partial<Profile> = { roadmap: ["reflect", "pause", "sort"], acquires: ["found"] };

test("the lesson for the habit they are on comes second, and the rest as numbered", () => {
  expect(ids(emptyData())).toEqual([1, 2, 3, 4, 5, 6]);
  expect(ids(withRoadmap(emptyData(), ["sort"]))).toEqual([1, 5, 2, 3, 4, 6]);
  expect(ids(withRoadmap(emptyData(), ["reflect"]))).toEqual([1, 2, 3, 4, 5, 6]);
  const settled = withProfile(emptyData(), { roadmap: ["pause", "sort"], settled: ["pause"] });
  expect(ids(settled)).toEqual([1, 5, 2, 3, 4, 6]);
  expect(courseOrder(emptyData(), days, "supporter").map((d) => d.id)).toEqual(["supporter-1"]);
});

test("things that come in free or found bring that lesson forward, and buying doesn't", () => {
  expect(ids(withProfile(emptyData(), STREET))).toEqual([1, 4, 2, 3, 5, 6]);
  expect(ids(withProfile(emptyData(), { ...STREET, acquires: ["bought"] }))).toEqual([
    1, 2, 3, 4, 5, 6,
  ]);
  // The habit they are on still goes first.
  expect(ids(withProfile(emptyData(), { ...STREET, roadmap: ["sort"] }))).toEqual([
    1, 5, 4, 2, 3, 6,
  ]);
});

test("someone who keeps coming with free things gets that lesson first, whatever they did with them", () => {
  const tempted = (d: Data, ...routes: Route[]) =>
    applyChanges(
      d,
      routes.map((route, i) =>
        put("pauses", {
          ...{ id: `p${i}`, createdAt: i, updatedAt: i, route },
          outcome: i ? "left" : "took",
        } as PauseRecord),
      ),
    );
  const why = (d: Data) => nextLesson(d, days, "me");
  expect(ids(tempted(emptyData(), "found", "bought", "bought"))[0]).toBe(1);
  const often = tempted(emptyData(), "found", "free");
  expect(why(often)).toMatchObject({ day: { number: 4 }, reason: { kind: "freeFinds" } });
  // Once it is read, the rest come as they always did.
  expect(why(finish(often, 4, "2027-01-05T09:00:00"))?.day.number).toBe(1);
});

test("someone who looks back on their days doesn't have to start with the lesson about it", () => {
  const evenings = ["2027-01-05", "2027-01-06", "2027-01-07"].map((id) =>
    put("reflections", { id, createdAt: 1, updatedAt: 1 } as Reflection),
  );
  expect(ids(applyChanges(emptyData(), evenings.slice(1)))[0]).toBe(1);
  expect(ids(applyChanges(emptyData(), evenings))).toEqual([2, 3, 4, 5, 6, 1]);
});

test("a roadmap that changes later moves what is ahead, not what is done", () => {
  let d = withRoadmap(emptyData(), ["pause"]);
  d = finish(d, 1, "2027-01-05T09:00:00");
  d = finish(d, 2, "2027-01-06T09:00:00");
  d = finish(d, 4, "2027-01-07T09:00:00");
  expect(ids(withRoadmap(d, ["sort"]))).toEqual([1, 2, 4, 5, 3, 6]);
});

test("it says why a lesson is suggested", () => {
  const why = (d: Data) => nextLesson(d, days, "me")?.reason;
  const first = finish(emptyData(), 1, "2027-01-05T09:00:00");
  expect(why(emptyData())).toEqual({ kind: "first" });
  expect(why(first)).toEqual({ kind: "next" });
  expect(why(withProfile(first, STREET))).toEqual({ kind: "comesIn" });
  expect(why(withRoadmap(first, ["sort"]))).toEqual({ kind: "habit", habit: "sort", said: "next" });
  const said = withProfile(first, { roadmap: ["pause"], answers: { incoming: "often" } });
  expect(why(said)).toEqual({ kind: "habit", habit: "pause", said: "incoming" });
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
  expect(nextLesson(d, days, "me")).toBeNull();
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
    expect(paths(save(emptyData(), { path: "tight" }))).toBe("unsure");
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
