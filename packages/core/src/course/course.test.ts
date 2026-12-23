import { applyChanges, emptyData, patchMain, profileOf, settingsOf } from "../data";
import { addRoom, roomInFocus } from "../rooms";
import type { Data, HabitKey } from "../types";
import { chosenBeliefs, courseOrder, currentLesson, dayStatus, finishDay, saveCard } from ".";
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

test("the biggest sticking point's day comes after Days 1 and 2", () => {
  expect(ids(emptyData())).toEqual([1, 2, 3, 4, 5, 6]);
  expect(ids(withRoadmap(emptyData(), ["sort"]))).toEqual([1, 2, 5, 3, 4, 6]);
  expect(ids(withRoadmap(emptyData(), ["reflect"]))).toEqual([1, 2, 3, 4, 5, 6]);
  expect(courseOrder(emptyData(), days, "supporter").map((d) => d.id)).toEqual(["supporter-1"]);
});

test("a roadmap that changes later moves what is ahead, not what is done", () => {
  let d = withRoadmap(emptyData(), ["pause"]);
  d = finish(d, 1, "2027-01-05T09:00:00");
  d = finish(d, 2, "2027-01-06T09:00:00");
  d = finish(d, 4, "2027-01-07T09:00:00");
  expect(ids(withRoadmap(d, ["sort"]))).toEqual([1, 2, 4, 5, 3, 6]);
});

test("one lesson opens each morning, and a gap changes nothing", () => {
  const status = (d: Data, id: string, today: string) => dayStatus(d, days, "me", id, today);
  let d = emptyData();
  expect(status(d, "me-1", "2027-01-05")).toBe("open");
  expect(status(d, "me-2", "2027-01-05")).toBe("later");
  d = applyChanges(d, saveCard(d, days[0]!, 1, {}, at("2027-01-05T20:00:00")));
  expect(status(d, "me-1", "2027-01-05")).toBe("inProgress");
  // Finished at 1 am: still the evening of the 5th, so the next one opens at 4 am.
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
    { type: "pick", id: "room", savesTo: "profile.firstRoom" },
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

  test("the room they pick becomes the one to start with, if they have one like it", () => {
    const room = (id: string, kind: "kitchen" | "bedroom", now: number) => (d: Data) =>
      applyChanges(d, addRoom(d, { id, kind, name: id, purpose: "" }, now));
    const d = room("b", "bedroom", 2)(room("a", "kitchen", 1)(emptyData()));
    expect(roomInFocus(d)?.id).toBe("a");
    const bedroom = save(d, { room: "bedroom" });
    expect(roomInFocus(bedroom)?.id).toBe("b");
    for (const other of ["bathroom", "unsure", ""])
      expect(roomInFocus(save(bedroom, { room: other }))?.id).toBe("b");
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
