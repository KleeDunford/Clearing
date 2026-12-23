import { applyChanges, emptyData, patchMain, profileOf, put, settingsOf } from "../data";
import {
  closeLater,
  finishOnramp,
  HABITS,
  keepOnramp,
  newOnramp,
  reorderRoadmap,
} from "../roadmap";
import type { OnrampDraft } from "../roadmap";
import { activeRooms, addRoom, addStep, rateRoom, ratingsOf } from "../rooms";
import { answerSafety } from "../safety";
import { addOwnWords } from "../reframes";
import { DAY_MS } from "../time";
import type { Data, HabitKey, Reflection } from "../types";
import { exportData, importChanges, importInto, parseBackup } from ".";

const THEN = new Date("2027-01-05T19:00:00").getTime();
const NOW = new Date("2027-03-20T19:00:00").getTime();

const run = (data: Data, ...rules: ((d: Data) => ReturnType<typeof importChanges>)[]) =>
  rules.reduce((d, rule) => applyChanges(d, rule(d)), data);

const welcome = (more: Partial<OnrampDraft>): OnrampDraft => ({ ...newOnramp(), ...more });
const trial = (thing: string, startedAt: number): OnrampDraft["firstTry"] => ({
  thing,
  predicted: 6,
  decision: "keep",
  end: 3,
  startedAt,
  endedAt: startedAt + 60_000,
});

const ORDER: HabitKey[] = ["safe", "place", "sort", "pause", "reflect"];
const HOPE = "Carol comes for lunch and we eat at the table";

/** Ten weeks on the old phone. */
const old = run(
  emptyData(),
  (d) =>
    finishOnramp(
      d,
      welcome({
        why: HOPE,
        values: ["Cook a real meal"],
        room: { kind: "bedroom", name: "Bedroom", purpose: "Sleep in my own bed" },
        firstTry: trial("A blue cup", THEN),
      }),
      THEN,
    ),
  (d) => {
    const [bedroom] = activeRooms(d);
    return [
      ...addStep(d, bedroom!.id, { id: "s1", text: "Clear the chair", safety: false }, THEN + 1),
      ...addRoom(
        d,
        { id: "kitchen", name: "Kitchen", kind: "kitchen", purpose: "Make soup" },
        THEN,
      ),
    ];
  },
  (d) => rateRoom(d, activeRooms(d)[0]!.id, 2, "Boxes", THEN + DAY_MS),
  (d) => answerSafety(d, "paths", "ok", THEN + DAY_MS),
  (d) => [patchMain(d, "settings", { textSize: "larger", discreet: true }, THEN)],
  // The questions of the second day, and an order of their own.
  (d) => closeLater(d, "habits", true, THEN + DAY_MS),
  (d) => reorderRoadmap(d, ORDER, THEN + DAY_MS),
);
const parsed = parseBackup(JSON.stringify(exportData(old, NOW - DAY_MS, "0.1.0")));
if (!parsed.ok) throw new Error(parsed.problem);
const file = parsed.backup;
const bedroomId = activeRooms(old)[0]!.id;

const bringIn = (here: Data, now = NOW) => {
  const after = applyChanges(here, importChanges(here, file, now));
  // The same file again changes nothing, today or next month.
  expect(importChanges(after, file, now + 1)).toEqual([]);
  expect(importChanges(after, file, now + 40 * DAY_MS)).toEqual([]);
  return after;
};
const words = (d: Data) => Object.values(d.ownWords).map((w) => w.text);

test("into an empty app: the old life, as it was", () => {
  expect(importInto(emptyData(), file, NOW)).toBe("empty");
  const after = bringIn(emptyData());
  expect({ ...after, settings: {} }).toEqual({ ...old, settings: {} });
  expect(settingsOf(after)).toMatchObject({ textSize: "larger", discreet: true });
});

test("into an app where the welcome was just answered: the old words win, the new ones are kept", () => {
  const start = NOW - 60_000;
  const here = run(
    emptyData(),
    (d) =>
      finishOnramp(
        d,
        welcome({
          why: "My grandson can stay over",
          values: ["Have friends over"],
          room: { kind: "bedroom", name: "Bedroom", purpose: "Get dressed without hunting" },
          safety: "problem",
          firstTry: trial("An umbrella", start),
        }),
        start,
      ),
    (d) => closeLater(d, "home", false, start),
  );
  expect(importInto(here, file, NOW)).toBe("new");
  const after = bringIn(here);

  const profile = profileOf(after);
  expect(profile).toMatchObject({
    why: HOPE,
    roadmap: ORDER,
    onrampDoneAt: THEN,
    firstRoomId: bedroomId,
  });
  expect(profile.values).toEqual(["Cook a real meal", "Have friends over"]);
  // What was asked in either life isn't asked again.
  expect(Object.keys(profile.asked!).sort()).toEqual(["habits", "home"]);

  // One bedroom, with its step, its rating and its own purpose. Both rooms keep their places.
  expect(activeRooms(after).map((r) => [r.name, r.purpose, r.steps.length])).toEqual([
    ["Bedroom", "Sleep in my own bed", 1],
    ["Kitchen", "Make soup", 0],
  ]);
  expect(ratingsOf(after, bedroomId)).toHaveLength(1);
  // What had to give way is in the notebook.
  expect(words(after).sort()).toEqual(["Get dressed without hunting", "My grandson can stay over"]);

  // What they said tonight about the way to the door is newer than the file.
  expect(after.safety.main!.answers.paths).toBe("problem");
  // Two small tries are two sessions.
  expect(
    Object.values(after.sorts)
      .map((s) => s.area)
      .sort(),
  ).toEqual(["A blue cup", "An umbrella"]);
  expect(settingsOf(after)).toMatchObject({ textSize: "larger", discreet: true });
});

test("into an app where the welcome was skipped: nothing of the skipping is left", () => {
  const here = run(emptyData(), (d) => finishOnramp(d, welcome({}), NOW - 1000));
  expect(profileOf(here).roadmap).toEqual(HABITS);
  const after = bringIn(here);
  expect(profileOf(after)).toMatchObject({ why: HOPE, roadmap: ORDER });
  expect(activeRooms(after)).toHaveLength(2);
  expect(words(after)).toEqual([]);
});

test("into a welcome that was left half-way: it is over, and what was typed is kept", () => {
  const draft = welcome({ step: "room", why: "Paint again" });
  const here = run(emptyData(), (d) => keepOnramp(d, draft, NOW - 1000));
  expect(importInto(here, file, NOW)).toBe("new");
  const after = bringIn(here);
  expect(profileOf(after)).toMatchObject({ why: HOPE, roadmap: ORDER, onrampDoneAt: THEN });
  expect(profileOf(after).answers).toEqual(profileOf(old).answers);
  expect(words(after)).toEqual(["Paint again"]);
});

test("into an app with weeks of its own: this life leads, and nothing of the other is dropped", () => {
  const start = NOW - 30 * DAY_MS;
  const evening = (date: string, at: number): Reflection => ({
    id: date,
    createdAt: at,
    updatedAt: at,
    cameIn: [],
    wentOut: [],
    pauseIds: [],
    sortIds: ["first-try"],
    urgesRidden: 0,
    feelings: [],
    beliefs: [],
    reframe: "",
    learned: "",
    dayRating: 3,
  });
  const here = run(
    emptyData(),
    (d) =>
      finishOnramp(
        d,
        welcome({
          why: "A quiet place to read",
          room: { kind: "bedroom", name: "bedroom ", purpose: "Read in bed" },
          firstTry: trial("A scarf", start),
        }),
        start,
      ),
    (d) => answerSafety(d, "stairs", "problem", start),
    (d) => [put("reflections", evening("2027-02-19", start))],
    (d) => {
      const id = activeRooms(d)[0]!.id;
      return [
        ...addStep(d, id, { id: "x", text: "clear the chair", safety: false }, start),
        ...rateRoom(d, id, 4, "", start + DAY_MS),
      ];
    },
    (d) => addOwnWords(d, { id: "o", kind: "rule", text: "One in, one out", belief: null }, start),
  );
  expect(importInto(here, file, NOW)).toBe("lived");
  const after = bringIn(here);

  expect(profileOf(after)).toMatchObject({
    why: "A quiet place to read",
    roadmap: profileOf(here).roadmap,
    firstRoomId: bedroomId,
  });
  // One bedroom again, with one chair to clear and the ratings of both.
  const [bedroom, kitchen, ...more] = activeRooms(after);
  expect([bedroom!.name, bedroom!.purpose, kitchen!.name, more]).toEqual([
    "bedroom",
    "Read in bed",
    "Kitchen",
    [],
  ]);
  expect(bedroom!.steps).toHaveLength(1);
  expect(ratingsOf(after, bedroomId).map((r) => r.use)).toEqual([2, 4]);
  expect(words(after).sort()).toEqual([HOPE, "One in, one out", "Sleep in my own bed"]);
  expect(after.safety.main!.answers).toEqual({ paths: "ok", stairs: "problem" });
  // The look-back still finds the session it is about.
  const [sortId] = after.reflections["2027-02-19"]!.sortIds;
  expect(after.sorts[sortId!]!.area).toBe("A scarf");
  // How this phone looks is their choice here.
  expect(settingsOf(after)).toMatchObject({ textSize: "normal", discreet: false });
});

test("two bedrooms that go by different names stay two on a phone with days of its own", () => {
  const start = NOW - 30 * DAY_MS;
  const here = run(
    emptyData(),
    (d) => finishOnramp(d, welcome({}), start),
    (d) =>
      addRoom(d, { id: "mine", name: "Back bedroom", kind: "bedroom", purpose: "Guests" }, start),
  );
  expect(activeRooms(bringIn(here)).map((r) => r.name)).toContain("Back bedroom");
  expect(activeRooms(bringIn(here))).toHaveLength(3);
});
