/** The lines of an evening are true of the day they stand on, and none comes back too soon. */
import { addDays, blankDay, closingFor, lineInTurn } from "@clearing/core";
import type { Data, Feeling, ReflectionDraft } from "@clearing/core";
import { reflect } from "./index";
import { closingLines, thoughtQuestions, thoughtsToRead } from "./lines";

const FEELINGS = Object.keys(reflect.felt.feelings) as Feeling[];

/** The same 200 days every time. */
let seed = 7;
const chance = (p: number) => (seed = (seed * 16807) % 2147483647) / 2147483647 < p;
const days = Array.from({ length: 200 }, (_, i): ReflectionDraft => ({
  ...blankDay(addDays("2027-01-01", i)),
  dayRating: chance(0.3) ? null : (((seed % 5) + 1) as 1 | 2 | 3 | 4 | 5),
  feelings: FEELINGS.filter(() => chance(0.2)),
  cameIn: chance(0.3) ? [{ id: "a", what: "", route: null, pauseId: null }] : [],
  urgesRidden: chance(0.2) ? 1 : 0,
  learned: chance(0.4) ? "Rain" : "",
}));

/** A word that says of them that they feel so. */
const NAMES: Record<Feeling, RegExp> = {
  calm: /\bcalm/i,
  hopeful: /\bhope/i,
  proud: /\bproud/i,
  tired: /\btired\b/i,
  lonely: /\blonely\b/i,
  anxious: /\banxious|worr|afraid/i,
  sad: /\bsad\b|\bgrie/i,
  angry: /\bangry|\banger/i,
  ashamed: /\bashamed|\bshame/i,
  bored: /\bbored/i,
  overwhelmed: /overwhelm|too much/i,
  irritated: /irritat/i,
};
/** What they haven't said, on any day at all. */
const NEVER = /harsh|blame|fault|silly|mistake|sorry|your best|something warm|got through it/i;

test("on 200 days, no line names a feeling they didn't pick, or a hard day they didn't have", () => {
  const seen = new Set(days.map(closingFor));
  expect([...seen].sort()).toEqual(["cameIn", "hard", "practice", "quiet", "usual"]);
  for (const day of days) {
    const lines = closingLines(day);
    // Only a hard day is answered at all.
    expect(lines.length > 0).toBe(closingFor(day) === "hard");
    for (const line of lines) {
      expect(line).not.toMatch(NEVER);
      const ofTheDay = line.replace(/^Being lonely is hard/, "");
      if (day.dayRating === null) expect(ofTheDay).not.toMatch(/\bhard\b/i);
      if (day.dayRating !== 1) expect(ofTheDay).not.toMatch(/^It was hard|was hard, and|You had a/);
      for (const feeling of FEELINGS)
        if (!day.feelings.includes(feeling)) expect(line).not.toMatch(NAMES[feeling]);
    }
    for (const line of [...thoughtQuestions(day), ...thoughtsToRead]) {
      expect(line).not.toMatch(NEVER);
      expect(line).not.toMatch(
        /(?<!if |when )you(’re| are| feel| were) (sad|angry|asham|tired|anx)/i,
      );
    }
    if (!day.feelings.length) expect(thoughtQuestions(day).join()).not.toMatch(/you felt/);
  }
});

const inTurn = (linesFor: (day: ReflectionDraft) => readonly string[], evenings = days) => {
  const reflections: Record<string, object> = {};
  return evenings.map((day) => {
    const line = lineInTurn({ reflections } as unknown as Data, day, linesFor);
    reflections[day.id] = day;
    return line;
  });
};

test("a question, or a thought to read, comes back after a month at the soonest", () => {
  for (const linesFor of [thoughtQuestions, () => thoughtsToRead]) {
    const said = inTurn(linesFor);
    said.forEach((line, i) => {
      if (line) expect(said.slice(Math.max(0, i - 31), i)).not.toContain(line);
    });
  }
  expect(new Set(thoughtsToRead).size).toBe(thoughtsToRead.length);
});

test("ten hard evenings in a row have ten lines", () => {
  const row = days.slice(0, 10).map((day) => ({ ...day, dayRating: 2 as const, feelings: [] }));
  expect(new Set(inTurn(closingLines, row)).size).toBe(10);
});
