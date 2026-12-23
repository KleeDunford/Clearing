import {
  applyChanges,
  DAY_MS,
  emptyData,
  EVERY_DAY,
  HOUR_MS,
  journalDateFor,
  patchMain,
  put,
} from "@clearing/core";
import type { Data, Reflection, Settings } from "@clearing/core";
import { planReminders, readReminderId, WINDOW_DAYS } from "./reminder-plan";
import type { ReminderWords } from "./reminder-plan";

const words: ReminderWords = {
  title: "Clearing",
  evening: ["a", "b", "c", "d", "e", "f", "g"],
  daytime: ["x", "y"],
  actions: { later: "In an hour", off: "Turn off" },
  channel: "Reminders",
};
const evening = (more: Partial<Settings["reminder"]> = {}) => ({
  reminder: { on: true, time: "20:00", weekdays: EVERY_DAY, ...more },
});
const withSettings = (patch: Partial<Settings>, data = emptyData()) =>
  applyChanges(data, [patchMain(data, "settings", patch, 1)]);
const lookBack = (data: Data, date: string) =>
  applyChanges(data, [put("reflections", { id: date, createdAt: 1, updatedAt: 1 } as Reflection)]);

const at = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(y, m - 1, d, h, min).getTime();
/** Tuesday morning. */
const NOW = at(2027, 1, 5, 9);
const dates = (data: Data, now = NOW) =>
  planReminders(data, words, now).map((r) => readReminderId(r.id).date);

test("nothing is planned until something is turned on", () => {
  expect(planReminders(emptyData(), words, NOW)).toEqual([]);
});

test("four weeks ahead, one each evening at the chosen time, starting tonight", () => {
  const plan = planReminders(withSettings(evening()), words, NOW);
  expect(plan).toHaveLength(WINDOW_DAYS);
  expect(plan[0]!.at).toBe(at(2027, 1, 5, 20));
  expect(plan.at(-1)!.at).toBe(at(2027, 2, 1, 20));
});

test("both kinds together stay under the 64 an iPhone will hold", () => {
  const data = withSettings({
    ...evening(),
    nudge: { on: true, time: "10:00", weekdays: EVERY_DAY },
  });
  expect(planReminders(data, words, NOW)).toHaveLength(56);
});

test("tonight's is left out once its time has passed, or the look-back is saved", () => {
  const data = withSettings(evening());
  expect(dates(data, at(2027, 1, 5, 20, 1))[0]).toBe("2027-01-06");
  expect(dates(lookBack(data, "2027-01-05"))[0]).toBe("2027-01-06");
  // Yesterday's look-back says nothing about tonight.
  expect(dates(lookBack(data, "2027-01-04"))[0]).toBe("2027-01-05");
});

test("a saved look-back doesn't take back the daytime nudge", () => {
  const data = withSettings({ nudge: { on: true, time: "10:00", weekdays: EVERY_DAY } });
  expect(dates(lookBack(data, "2027-01-05"))[0]).toBe("2027-01-05");
});

test("only on the chosen weekdays, and never on none", () => {
  expect(dates(withSettings(evening({ weekdays: [6, 0] })))).toEqual([
    "2027-01-09",
    "2027-01-10",
    "2027-01-16",
    "2027-01-17",
    "2027-01-23",
    "2027-01-24",
    "2027-01-30",
    "2027-01-31",
  ]);
  expect(dates(withSettings(evening({ weekdays: [] })))).toEqual([]);
});

test("a time after midnight belongs to the night before", () => {
  const [first] = planReminders(
    withSettings(evening({ time: "00:30", weekdays: [2] })),
    words,
    NOW,
  );
  expect(readReminderId(first!.id).date).toBe("2027-01-05"); // Tuesday night…
  expect(first!.at).toBe(at(2027, 1, 6, 0, 30)); // …rings early on Wednesday.
  expect(journalDateFor(first!.at)).toBe("2027-01-05");
});

test("the words change every time, even for someone reminded once a week", () => {
  const texts = (weekdays: number[]) =>
    planReminders(withSettings(evening({ weekdays })), words, NOW).map((r) => r.body);
  expect(new Set(texts([6])).size).toBe(4);
  for (const days of [EVERY_DAY, [1, 3, 5], [6]]) {
    const list = texts(days);
    expect(list.every((text, i) => text !== list[i + 1])).toBe(true);
  }
});

test("the same evening always has the same words, whenever it is planned", () => {
  const data = withSettings(evening());
  const plan = planReminders(data, words, NOW);
  const nextDay = planReminders(data, words, NOW + DAY_MS);
  expect(nextDay.slice(0, -1)).toEqual(plan.slice(1));
});

test("8 pm stays 8 pm when the clocks change", () => {
  // Summer time starts on March 14, 2027 and ends on November 7, in New York.
  const spring = planReminders(withSettings(evening()), words, at(2027, 3, 13, 9));
  expect(spring[1]!.at - spring[0]!.at).toBe(23 * HOUR_MS);
  const fall = planReminders(withSettings(evening()), words, at(2027, 11, 6, 9));
  expect(fall[1]!.at - fall[0]!.at).toBe(25 * HOUR_MS);
  for (const { at } of [...spring, ...fall]) expect(new Date(at).getHours()).toBe(20);
});

test("a supporter gets no reminder to look back", () => {
  const data = withSettings(evening());
  const supporter = applyChanges(data, [patchMain(data, "profile", { audience: "supporter" }, 1)]);
  expect(planReminders(supporter, words, NOW)).toEqual([]);
});

test("a time that can't be read, or no words, plans nothing instead of crashing", () => {
  expect(dates(withSettings(evening({ time: "" })))).toEqual([]);
  expect(planReminders(withSettings(evening()), { ...words, evening: [] }, NOW)).toEqual([]);
});
