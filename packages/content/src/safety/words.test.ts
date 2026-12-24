import { applyChanges, answerSafety, emptyData, letterSteps, SAFETY_ITEMS } from "@clearing/core";
import type { LetterFrom, SafetyAnswer, SafetyItem } from "@clearing/core";
import { letterWords, safetyAnswers, safetyAnswerSaid, safetyWords } from ".";

const FROM: LetterFrom[] = ["landlord", "city", "court", "unsure"];
const DAY = "2027-01-29";
const letters = FROM.flatMap((from) => [null, DAY].map((day) => ({ from, day })));

/** Everything somebody with a letter can read, whoever it is from. */
const stepsOf = (letter: { from: LetterFrom; day: string | null }) =>
  letterSteps(letter).map((id) => letterWords.steps(letter)[id]);
const said = letters.flatMap((letter) => [
  ...stepsOf(letter).flatMap((step) => [step.do, step.how, step.button ?? ""]),
  ...letterWords.note(letter, ["exits", "paths", "stove"]).split("\n"),
  letterWords.company(letter),
  letterWords.went.title(letter.from, DAY),
  ...letterWords.went.options(letter.from).map((o) => o.label),
  letterWords.day(letter.from, DAY, "2027-01-05"),
  letterWords.settled.title(letter.from, true),
]);

test("a yes says what the question asks, and what is stored says whether it is right", () => {
  const meaning = (item: SafetyItem) =>
    Object.fromEntries(safetyAnswers(item).map((a) => [a.label, a.value]));
  // "Are there two ways out?" and "Is there anything near the stove that could burn?"
  expect(meaning("exits")).toMatchObject({ Yes: "ok", No: "problem" });
  expect(meaning("stove")).toMatchObject({ Yes: "problem", No: "ok" });
  expect(SAFETY_ITEMS.filter((item) => meaning(item).Yes === "problem")).toEqual([
    "stove",
    "heaters",
    "outlets",
    "water",
    "housing",
  ]);
  // An answer from before a question was turned round keeps its meaning, and is shown as it is said now.
  const old: SafetyAnswer = "problem";
  const data = applyChanges(emptyData(), answerSafety(emptyData(), "stove", old, 1));
  expect(data.safety.main?.answers.stove).toBe("problem");
  expect(safetyAnswerSaid("stove", old)).toBe("Yes");
  expect(safetyAnswerSaid("exits", old)).toBe("No");
  expect(safetyAnswerSaid("stairs", "na")).toBe(safetyWords.items.stairs.none);
});

test("every question asks one thing, for a yes or a no", () => {
  for (const item of SAFETY_ITEMS) {
    const { question, thing, right } = safetyWords.items[item];
    expect(question).toMatch(/^(Is|Are|Can|Do) [^?.]*\?$/);
    expect(thing).toBe(thing.toLowerCase());
    expect(right).toMatch(/^[A-Z][^.]*\.$/);
  }
});

test("names in a line are lower case, and a page says how much there is before it says it's fine", () => {
  const { row, list } = safetyWords;
  expect(row.fix("paths", 0)).toBe("To fix: the path to the door");
  expect(row.fix("exits", 1)).toBe("To fix: the way out and one more");
  expect(row.unsure("heaters", 2)).toBe("Worth a look: the heaters and 2 more");
  expect(list.names(["stairs", "heaters", "bed"])).toBe("The stairs, the heaters and the bed.");
  expect(list.summary({ problems: 0, unsure: 0, unasked: 3 })).not.toMatch(/nothing/i);
});

test("a letter that isn't from a court has nothing about one, and nothing is a name for them", () => {
  const court = /\bcourt|clerk|hearing|judge/i;
  for (const letter of letters) {
    const all = JSON.stringify([stepsOf(letter), letterWords.note(letter, [])]);
    if (letter.from === "landlord" || letter.from === "city") expect(all).not.toMatch(court);
    if (letter.from === "court") expect(all).toMatch(court);
  }
  const never = /hoard|disab|clutter|\bshould\b|\bjust\b|\bonly\b|undefined|null|[—!]/i;
  expect(said.filter((s) => never.test(s))).toEqual([]);
  expect(JSON.stringify(letterWords.time)).not.toMatch(/hoard|disab/i);
  // The condition comes before the right it gives.
  expect(letterWords.time.body.at(-1)).toMatch(/^If a health condition makes this hard/);
});

test("the note is four plain lines, and says as clear what they said is clear", () => {
  const letter = { from: "landlord", day: DAY } as const;
  expect(letterWords.note(letter, ["exits", "stove"]).split("\n")).toEqual([
    "I got your letter about the inspection on Friday, January 29.",
    "I’m working on it.",
    "Two ways out open all the way and the stove is clear.",
    "Could we talk about that day?",
  ]);
  expect(letterWords.note({ from: "city", day: null }, []).split("\n")).toEqual([
    "I got your letter about my home.",
    "I’m working on it.",
    "Could we talk about how much time I have?",
  ]);
});

test("its day is said without counting", () => {
  expect(letterWords.day("landlord", DAY, "2027-01-05")).toBe("Inspection on Friday, January 29");
  expect(letterWords.day("court", DAY, DAY)).toBe("Court today");
});
