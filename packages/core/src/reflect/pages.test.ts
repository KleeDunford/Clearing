import { applyChanges, emptyData, put } from "../data";
import { stillLeaving } from "../sort/leaving";
import { blankDay, dayToRead, keptThoughts, saveReflection } from ".";
import type { Change, Collections, Data, PauseRecord, Reflection, SortSession } from "../types";
import {
  changeWords,
  dayBefore,
  isPlainDay,
  joinPlainDays,
  leftThere,
  openPage,
  sentencesOf,
  stillWaiting,
  takeOutLines,
  wordsOfDay,
} from "./pages";
import type { OwnLine } from "./pages";

const DAY = "2027-01-05";
const EVENING = new Date("2027-01-05T20:00:00").getTime();
const LATER = EVENING + 30 * 86_400_000;
const stamps = { createdAt: 1, updatedAt: 1 };

const data = (...changes: Change[]) => applyChanges(emptyData(), changes);
const day = (id: string, patch: Partial<Reflection> = {}) =>
  put("reflections", { ...blankDay(id), ...stamps, ...patch } as Reflection);
const sort = (id: string, patch: Partial<SortSession>) =>
  put("sorts", {
    ...{ id, ...stamps, journalDate: DAY, area: id, hardest: "", easier: "", beliefs: [] },
    ...patch,
  } as SortSession);
const pause = (id: string, patch: Partial<PauseRecord>) =>
  put("pauses", {
    ...{ id, ...stamps, journalDate: DAY, item: id, beliefs: [], waitResult: null },
    ...patch,
  } as PauseRecord);
const thing = (id: string) => ({ id, what: id, route: "free" as const, pauseId: null });

test("a text comes apart in sentences that together are the text again", () => {
  const pieces = (text: string) => {
    expect(sentencesOf(text).join("")).toBe(text);
    return sentencesOf(text).map((s) => s.trim());
  };
  expect(pieces("I cried. Then Carol called! Did it help? A bit")).toEqual([
    ...["I cried.", "Then Carol called!", "Did it help?", "A bit"],
  ]);
  expect(pieces("Mr. Alvarez took them. I said ok.")).toEqual([
    ...["Mr. Alvarez took them.", "I said ok."],
  ]);
  expect(pieces("No period\nand a new line\n\nand another")).toEqual(
    [...["No period", "and a new line", "", "and another"]].filter(Boolean),
  );
  expect(pieces('She said "keep it." I did... twice. It was $4.50 at 7.30')).toEqual([
    ...['She said "keep it."', "I did...", "twice.", "It was $4.50 at 7.30"],
  ]);
  expect(pieces("one line")).toEqual(["one line"]);
  expect(pieces("")).toEqual([]);
});

test("sentences, things and feelings can each be taken out of a closed day, and put back", () => {
  const saved = {
    learned: "Carol called. I am a silly old woman.",
    reframe: "Enough is plenty",
    keepThought: true,
    cameIn: [thing("lamp"), thing("mug")],
    feelings: ["ashamed" as const],
    urgesRidden: 2,
  };
  const d = data(day(DAY, saved), sort("drawer", { hardest: "Her letters. All of them." }));
  const before = dayBefore(d, DAY)!;
  const out = (from: Data, ...lines: OwnLine[]) =>
    applyChanges(from, takeOutLines(from, before, lines, LATER));

  const one = out(d, { in: "learned", at: 1 });
  expect(one.reflections[DAY]).toMatchObject({ ...saved, learned: "Carol called." });
  const all = out(
    one,
    { in: "learned", at: 0 },
    { in: "learned", at: 1 },
    { in: "reframe", at: 0 },
    { in: "cameIn", id: "lamp" },
    { in: "feelings" },
    { in: "leftThere" },
    { in: "hardest", id: "drawer", at: 1 },
  );
  expect(all.reflections[DAY]).toMatchObject({ learned: "", reframe: "", feelings: [] });
  expect(all.reflections[DAY]).toMatchObject({ urgesRidden: 0, thingsTakenOut: true });
  expect(all.reflections[DAY]).not.toHaveProperty("keepThought");
  expect(all.reflections[DAY]!.cameIn.map((c) => c.id)).toEqual(["mug"]);
  expect(all.sorts.drawer).toMatchObject({ hardest: "Her letters.", updatedAt: 2 });
  // Every one of them can be put back, by itself or together.
  expect(out(all, { in: "feelings" }).reflections[DAY]).toMatchObject({ ...saved, feelings: [] });
  const back = out(all);
  expect(back.reflections[DAY]).toMatchObject(saved);
  expect(back.reflections[DAY]).not.toHaveProperty("thingsTakenOut");
  expect(back.sorts.drawer!.hardest).toBe("Her letters. All of them.");
});

test("a thing whose line is taken out waits to leave again, until the line is back", () => {
  const plan = { way: "bin" as const, when: DAY, done: true, leftOn: DAY };
  const part = { what: "Rags", plan };
  const pile = { letGoWhat: "Towels", letGoPlan: plan, alsoLeaves: [part, part] };
  const told = data(sort("s", { ...pile, hardest: "The blue one." }));
  const d = applyChanges(told, saveReflection(told, blankDay(DAY), EVENING));
  const before = dayBefore(d, DAY)!;
  expect(before.day.wentOut.map((w) => w.what)).toEqual(["Towels", "Rags", "Rags"]);
  const lines: OwnLine[] = [
    { in: "hardest", id: "s", at: 0 },
    ...before.day.wentOut.slice(0, 2).map(({ id }) => ({ in: "wentOut", id }) as const),
  ];
  const out = applyChanges(d, takeOutLines(d, before, lines, LATER));
  const waits = (d: Data) => stillLeaving(d).map((l) => l.what);
  expect(waits(out)).toEqual(["Towels", "Rags"]);
  expect(dayToRead(out, DAY)!.wentOut).toHaveLength(1);
  expect(out.sorts.s!.hardest).toBe("");
  const back = applyChanges(out, takeOutLines(out, before, lines.slice(0, 1), LATER));
  expect(waits(back)).toEqual([]);
  expect(back.sorts.s!.letGoPlan).toEqual(plan);
  expect(dayToRead(back, DAY)!.wentOut).toEqual(before.day.wentOut);
});

test("what is taken out does not come in again from the tool it came from", () => {
  let d = data(day(DAY), pause("lamp", { outcome: "took", route: "gift" }));
  const before = dayBefore(d, DAY)!;
  expect(before.day.cameIn).toHaveLength(1);
  const line = { in: "cameIn", id: before.day.cameIn[0]!.id } as const;
  d = applyChanges(d, takeOutLines(d, before, [line], LATER));
  expect(dayBefore(d, DAY)!.day.cameIn).toEqual([]);
});

test("their own words can be changed on any day, and nothing else moves", () => {
  const facts = { cameIn: [thing("lamp")], dayRating: 2 as const, reframe: "I can wait" };
  let d = data(
    day(DAY, { ...facts, keepThought: true, learned: "Teh rain" }),
    sort("drawer", { hardest: "Her leters" }),
  );
  expect(wordsOfDay(d, DAY)).toEqual({
    ...{ learned: "Teh rain", reframe: "I can wait", keepThought: true },
    notes: { drawer: { hardest: "Her leters", easier: "" } },
  });
  d = applyChanges(
    d,
    changeWords(
      d,
      DAY,
      { learned: "The rain ", notes: { drawer: { hardest: "Her letters", easier: "" } } },
      LATER,
    ),
  );
  expect(d.reflections[DAY]).toMatchObject({ ...facts, keepThought: true, learned: "The rain" });
  expect(d.sorts.drawer).toMatchObject({ hardest: "Her letters", updatedAt: 2 });
  // Nothing changed, so nothing is written. An empty thought isn't kept.
  expect(changeWords(d, DAY, wordsOfDay(d, DAY), LATER)).toEqual([]);
  d = applyChanges(d, changeWords(d, DAY, { reframe: " " }, LATER));
  expect(d.reflections[DAY]).not.toHaveProperty("keepThought");
  expect(changeWords(d, "2026-01-01", { learned: "x" }, LATER)).toEqual([]);
});

test("things they left are said by name, and those that wait are on the day they began", () => {
  const d = data(
    pause("Blue lamp", { outcome: "left" }),
    pause("Bandsaw", { outcome: "waiting" }),
    pause("Old one", { outcome: "waiting", journalDate: "2027-01-02" }),
  );
  const saved = applyChanges(
    d,
    saveReflection(d, dayBefore(applyChanges(d, [day(DAY)]), DAY)!.day, EVENING),
  );
  const reflection = saved.reflections[DAY]!;
  expect(leftThere(saved, reflection).known.map((p) => p.item)).toEqual(["Blue lamp"]);
  expect(leftThere(saved, { ...reflection, urgesRidden: 3 }).others).toBe(2);
  expect(leftThere(saved, { ...reflection, urgesRidden: 0 })).toEqual({ known: [], others: 0 });
  expect(stillWaiting(saved, DAY).map((p) => p.item)).toEqual(["Bandsaw"]);
});

test("plain days that follow each other are one row", () => {
  const rows = ["2027-01-09", "2027-01-08", "2027-01-07", "2027-01-05", "2027-01-04"];
  const plain = (date: string) => date !== "2027-01-07";
  const joined = joinPlainDays(
    rows.map((date) => ({ date })),
    (r) => plain(r.date),
  );
  expect(joined.map((group) => group.map((r) => r.date))).toEqual([
    ["2027-01-09", "2027-01-08"],
    ["2027-01-07"],
    ["2027-01-05", "2027-01-04"],
  ]);
  const d = data(sort("drawer", {}));
  const quiet = { ...blankDay("2027-01-01"), ...stamps } as Reflection;
  expect(isPlainDay(d, { ...quiet, dayRating: 4 })).toBe(true);
  // Sorted, wrote, felt, left something, had a hard one, or took a line out: a day to itself.
  expect(isPlainDay(d, { ...quiet, id: DAY })).toBe(false);
  for (const patch of [
    { learned: "Rain" },
    { feelings: ["calm" as const] },
    { urgesRidden: 1 },
    { dayRating: 1 as const },
    { thingsTakenOut: true },
  ])
    expect(isPlainDay(d, { ...quiet, ...patch })).toBe(false);
});

test("the notebook opens on their last own words, and never on the words of a hard day", () => {
  expect(openPage(emptyData())).toBeNull();
  const wrote = day("2027-01-02", { learned: "Carol called", dayRating: 4 });
  const quiet = day("2027-01-03");
  expect(openPage(data(wrote, quiet))).toMatchObject({ day: { id: "2027-01-02" }, covered: false });
  const hard = day("2027-01-04", { learned: "I gave them away", dayRating: 1 });
  expect(openPage(data(wrote, quiet, hard))).toMatchObject({
    ...{ day: { id: "2027-01-04" }, covered: true },
  });
  const after = day("2027-01-05");
  expect(openPage(data(wrote, hard, after))!.day.id).toBe("2027-01-02");
  // Nothing written yet: the last day as it is. A thought they didn't keep isn't read in passing.
  const thought = day("2027-01-02", { reframe: "I am silly" });
  expect(openPage(data(thought, quiet))!.day.id).toBe("2027-01-03");
});

test("the notebook keeps every thought they chose to keep, from the evenings too", () => {
  const d = data(
    day("2027-01-02", { reframe: "I can wait a day", keepThought: true }),
    day("2027-01-03", { reframe: "I am silly" }),
    put("ownWords", {
      ...{ id: "w", kind: "reframe", text: "Enough is plenty", belief: "control", notAgain: true },
      createdAt: EVENING,
    } as Collections["ownWords"]),
  );
  expect(keptThoughts(d).map((t) => [t.text, t.belief, t.notAgain])).toEqual([
    ["Enough is plenty", "control", true],
    ["I can wait a day", null, false],
  ]);
});
