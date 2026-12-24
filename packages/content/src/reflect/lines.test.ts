/** A month of evenings before any line comes back, whatever kind of days they were. */
import { addDays, blankDay, lineInTurn } from "@clearing/core";
import type { Data, ReflectClosing } from "@clearing/core";
import { closingLines, thoughtQuestions, thoughtsToRead } from "./lines";

const KINDS: ReflectClosing[] = ["hard", "cameIn", "practice", "quiet", "usual"];
const pools: Record<string, (kind: ReflectClosing) => string[]> = {
  "the end": closingLines,
  "the question": thoughtQuestions,
  "the one to read": () => thoughtsToRead,
};

/** One day of a kind, as core's `closingFor` tells them apart. */
const day = (date: string, kind: ReflectClosing) => ({
  ...blankDay(date),
  dayRating: kind === "hard" ? (2 as const) : null,
  cameIn: kind === "cameIn" ? [{ id: "a", what: "", route: null, pauseId: null }] : [],
  urgesRidden: kind === "practice" ? 1 : 0,
  learned: kind === "usual" ? "Rain" : "",
});

test("a quiet day gets no closing words, and a hard one no question", () => {
  expect(closingLines("quiet")).toEqual([]);
  expect(thoughtQuestions("hard")).toEqual([]);
});

describe.each(Object.entries(pools))("%s", (_name, linesFor) => {
  test.each(KINDS.filter((kind) => linesFor(kind).length))(
    "has more than a month of lines for a day like %s",
    (kind) => {
      const lines = linesFor(kind);
      expect(lines.length).toBeGreaterThan(31);
      expect(new Set(lines).size).toBe(lines.length);
    },
  );

  test("none comes back within a month, on days of every kind", () => {
    const reflections: Record<string, object> = {};
    const said: string[] = [];
    for (let i = 0; i < 90; i++) {
      const date = addDays("2027-01-01", i);
      const today = day(date, KINDS[(i * i + (i % 3)) % KINDS.length]!);
      said.push(lineInTurn({ reflections } as unknown as Data, today, linesFor));
      reflections[date] = { ...today, createdAt: i, updatedAt: i };
    }
    said.forEach((line, i) => {
      if (line) expect(said.slice(Math.max(0, i - 31), i)).not.toContain(line);
    });
  });
});
