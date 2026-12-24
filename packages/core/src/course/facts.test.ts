import { applyChanges, emptyData, patchMain, put } from "../data";
import { blankDay } from "../reflect";
import { addRoom } from "../rooms";
import { answerSafety, SAFETY_ITEMS } from "../safety";
import type { Data, Place, SafetyAnswer, SortSession } from "../types";
import { lastGuess, lessonFact, lessonShows } from "./facts";

const TODAY = "2027-01-20";
const at = (iso: string) => new Date(iso).getTime();
const NOW = at(`${TODAY}T10:00:00`);

const sort = (id: string, now: number, ratings: Partial<SortSession>) => (d: Data) =>
  applyChanges(d, [
    put("sorts", {
      id,
      createdAt: now,
      updatedAt: now,
      journalDate: TODAY,
      ...ratings,
    } as SortSession),
  ]);
/** One Pause a day, each somewhere. */
const pausesAt = (places: Place[]) =>
  applyChanges(
    emptyData(),
    places.map((place, i) => {
      const journalDate = `2027-01-${String(i + 5).padStart(2, "0")}`;
      const createdAt = at(`${journalDate}T10:00:00`);
      const pause = { id: `p${i}`, createdAt, updatedAt: createdAt, journalDate, place };
      return put("pauses", { ...pause, route: "found", beliefs: [], answers: {} } as never);
    }),
  );

test("a block waits for its fact, or for there being none", () => {
  const none = emptyData();
  const garage = { id: "g", kind: "garage", name: "Garage", purpose: "" } as const;
  const room = applyChanges(none, addRoom(none, garage, 1));
  const shows = (d: Data, block: Parameters<typeof lessonShows>[1]) => lessonShows(d, block, NOW);
  expect(shows(none, { when: "room" })).toBe(false);
  expect(shows(none, { unless: "room" })).toBe(true);
  expect(shows(room, { when: "room" })).toBe(true);
  expect(shows(room, { unless: ["guess", "room"] })).toBe(false);
  expect(shows(room, { when: "room", unless: "guess" })).toBe(true);
  expect(shows(none, {})).toBe(true);
});

test("the last guess is held against the hardest moment, and against nothing else", () => {
  let d = sort("a", 1, { predicted: 5, peak: 7, end: 2 })(emptyData());
  expect(lastGuess(d)).toEqual({ guess: 5, was: 7 });
  // It got worse after what they called the hardest moment.
  expect(lastGuess(sort("b", 2, { predicted: 6, peak: 4, end: 8 })(d))?.was).toBe(8);
  // How it was at the end isn't how hard it got, so this one is passed over.
  d = sort("b", 2, { predicted: 6, peak: null, end: 3 })(d);
  expect(lastGuess(d)).toEqual({ guess: 5, was: 7 });
  // One without a guess says nothing about guessing.
  expect(lastGuess(sort("c", 3, { predicted: null, peak: 4, end: 1 })(d))?.guess).toBe(5);
});

test("the safety list is done when every question has an answer, whatever it is", () => {
  const answers = Object.fromEntries(SAFETY_ITEMS.map((item) => [item, "unsure"]));
  const d = applyChanges(emptyData(), [patchMain(emptyData(), "safety", { answers }, 1)]);
  expect(lessonFact(d, "safetyDone", NOW)).toBe(true);
  expect(lessonFact(emptyData(), "safetyDone", NOW)).toBe(false);
  // What they weren't sure of is still open, and one answer is enough for that.
  const one = (answer: SafetyAnswer) =>
    applyChanges(emptyData(), answerSafety(emptyData(), "alarms", answer, 1));
  expect([d, one("problem"), one("ok"), emptyData()].map((x) => lessonFact(x, "safetyOpen", NOW))) //
    .toEqual([true, true, false, false]);
});

test("Patterns is asked about places only when it can answer", () => {
  const few = pausesAt(["curbside", "shop"]);
  expect(lessonFact(few, "places", NOW)).toBe(false);
  expect(lessonFact(few, "patterns", NOW)).toBe(false);
  const many = pausesAt(Array.from({ length: 9 }, () => "curbside"));
  expect(lessonFact(many, "places", NOW)).toBe(true);
  expect(lessonFact(many, "patterns", NOW)).toBe(false);
});

test("a lesson knows whether tonight is now, and whether the day is written already", () => {
  const tonight = (d: Data, time: string) =>
    (["evening", "lookedBack"] as const).map((fact) => lessonFact(d, fact, at(`${TODAY}T${time}`)));
  expect(tonight(emptyData(), "10:00:00")).toEqual([false, false]);
  expect(tonight(emptyData(), "19:37:00")).toEqual([true, false]);
  const day = { ...blankDay(TODAY), createdAt: 1, updatedAt: 1 };
  const written = applyChanges(emptyData(), [put("reflections", day)]);
  expect(tonight(written, "19:37:00")).toEqual([false, true]);
});
