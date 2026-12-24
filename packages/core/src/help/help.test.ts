import { goodTimeToCall, opensNext, opensToday, someoneToHelp } from ".";
import { emptyData } from "../data";
import type { CourseProgress } from "../types";

const FAMILY = { days: [1, 2, 3, 4, 5], from: 10, to: 22 };
/** What a line with these hours says at this moment in New York, given as UTC. */
const next = (utc: string) => {
  const at = opensNext(FAMILY, Date.parse(utc));
  return at === null ? "open" : new Date(at).toISOString();
};

test("on a Sunday evening the line opens on Monday at ten, New York time", () => {
  // 8:35 pm on January 10 in New York.
  expect(next("2027-01-11T01:35:00Z")).toBe("2027-01-11T15:00:00.000Z");
});

test("it is open from ten in the morning until ten at night", () => {
  expect(next("2027-01-11T14:59:00Z")).toBe("2027-01-11T15:00:00.000Z");
  expect(next("2027-01-11T15:00:00Z")).toBe("open");
  expect(next("2027-01-12T02:59:00Z")).toBe("open");
  expect(next("2027-01-12T03:00:00Z")).toBe("2027-01-12T15:00:00.000Z");
  // Friday night waits for Monday.
  expect(next("2027-01-16T04:00:00Z")).toBe("2027-01-18T15:00:00.000Z");
});

test("it opens today on the morning of the same day, and on no other", () => {
  const at = (local: string) => new Date(local).getTime();
  const opens = at("2027-01-12T10:00:00");
  expect(opensToday(opens, at("2027-01-12T08:10:00"))).toBe(true);
  expect(opensToday(opens, at("2027-01-11T23:10:00"))).toBe(false);
  // Before they have slept it could be either day.
  expect(opensToday(opens, at("2027-01-12T01:10:00"))).toBe(false);
  // Far west of New York one opens at three in the morning. That is tomorrow for everybody.
  expect(opensToday(at("2027-01-12T03:00:00"), at("2027-01-11T20:00:00"))).toBe(false);
});

test("summer time moves it by an hour, on the days the clocks change too", () => {
  expect(next("2027-07-06T13:30:00Z")).toBe("2027-07-06T14:00:00.000Z");
  // The clocks go forward on March 14, 2027 and back on November 7.
  expect(next("2027-03-13T12:00:00Z")).toBe("2027-03-15T14:00:00.000Z");
  expect(next("2027-11-06T12:00:00Z")).toBe("2027-11-08T15:00:00.000Z");
});

test("late at night, also after midnight, tomorrow is the day to call somebody", () => {
  const when = (hour: string) => goodTimeToCall(new Date(`2027-01-14T${hour}:20:00`).getTime());
  expect(["01", "03", "08", "16", "18", "20", "22"].map(when)).toEqual([
    "tomorrow",
    "tomorrow",
    "today",
    "today",
    "tonight",
    "tonight",
    "tomorrow",
  ]);
});

test("who came to mind in the lesson about support is somebody to ask for a hand", () => {
  const data = emptyData();
  expect(someoneToHelp(data)).toBe("");
  const lesson = { answers: { who: "  My neighbor Ana " } } as unknown as CourseProgress;
  expect(someoneToHelp({ ...data, course: { "me-9": lesson } })).toBe("My neighbor Ana");
});
