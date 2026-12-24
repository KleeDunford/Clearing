import { applyChanges, emptyData, patchMain, profileOf } from "../data";
import { saveCard } from "../course";
import type { Lesson } from "../course";
import { exportData, parseBackup } from "../backup";
import type { Change, Data } from "../types";
import {
  dialable,
  fightMayBeClose,
  finishVisit,
  hasPlan,
  hasVisitPage,
  hasVisitWords,
  lookedAt,
  notesFromVisits,
  saveTheirTown,
  saveVisitPage,
  supporterPlan,
  theirTown,
  visitKey,
  visitPage,
  visitStage,
} from ".";
import type { VisitPage } from ".";

const at = (local: string) => new Date(local).getTime();
const NOW = at("2027-01-10T09:00:00");
const lesson = (number: number, blocks: Lesson["cards"][number]["blocks"] = []): Lesson => ({
  id: `supporter-${number}`,
  audience: "supporter",
  number,
  habit: null,
  cards: [{ id: `supporter-${number}-c1`, blocks }],
});
const first = lesson(1, [
  { type: "write", id: "together", savesTo: "visit" },
  { type: "twoSides", id: "limits", savesTo: "visit" },
]);
const EMPTY = visitPage(emptyData());
const and = (data: Data, changes: Change[]) => applyChanges(data, changes);
/** Sunday the 10th, over breakfast. */
const planned = (page: Partial<VisitPage> = {}) =>
  and(
    emptyData(),
    saveVisitPage(
      emptyData(),
      { ...EMPTY, when: "2027-01-10", part: "morning", together: "Breakfast", ...page },
      NOW,
    ),
  );

test("what they write in the lessons is on the page, and the page can change it", () => {
  const answers = { together: "The crossword ", limits: ["Saturdays", "lend money"] };
  let data = and(emptyData(), saveCard(emptyData(), first, 0, answers, NOW));
  expect(visitPage(data)).toEqual({
    ...EMPTY,
    together: "The crossword",
    glad: "Saturdays",
    cant: "lend money",
  });

  const page = { ...visitPage(data), together: "", offer: "alarms" };
  data = and(data, saveVisitPage(data, page, NOW));
  expect(visitPage(data)).toEqual(page);
  // The lesson shows it as it is now, and starting the page starts no lesson.
  expect(profileOf(data).answers[visitKey("together")]).toBe("");
  expect(Object.keys(data.course)).toEqual(["supporter-1"]);
});

test("a page with nothing on it to read says so, and other answers are left alone", () => {
  expect(hasVisitPage(EMPTY)).toBe(false);
  expect(hasVisitPage({ ...EMPTY, putDown: "none" })).toBe(false);
  expect(hasVisitPage({ ...EMPTY, cant: "lend money" })).toBe(true);

  const profile = { ...profileOf(emptyData()), answers: { beliefs: ["memory"] } };
  const data = { ...emptyData(), profile: { main: profile } };
  const saved = and(data, saveVisitPage(data, { ...EMPTY, offer: "fun" }, NOW));
  expect(profileOf(saved).answers.beliefs).toEqual(["memory"]);
});

test("their own words for an offer go when they offer something else, and a time goes with its day", () => {
  const own = { ...EMPTY, offer: "own", offerOwn: "Fix the porch light", part: "evening" as const };
  expect(visitPage(and(emptyData(), saveVisitPage(emptyData(), own, NOW)))).toMatchObject({
    offerOwn: "Fix the porch light",
    part: "",
  });
  const other = { ...own, offer: "alarms" };
  expect(visitPage(and(emptyData(), saveVisitPage(emptyData(), other, NOW))).offerOwn).toBe("");
});

test.each([
  ["2027-01-09T22:00:00", "coming"],
  ["2027-01-10T07:30:00", "today"],
  ["2027-01-10T12:50:00", "today"],
  ["2027-01-10T18:00:00", "after"],
  // Two in the morning is still the night of the visit.
  ["2027-01-11T02:00:00", "after"],
  ["2027-01-17T09:00:00", "after"],
  // An old visit never stands there as if it were to come.
  ["2027-01-18T09:00:00", "open"],
])("a morning visit on the 10th, at %s: %s", (now, stage) => {
  expect(visitStage(planned(), at(now))).toBe(stage);
});

test("an evening visit is asked about the next day, and a plan without a day waits for one", () => {
  const evening = planned({ part: "evening" });
  expect(visitStage(evening, at("2027-01-10T21:00:00"))).toBe("today");
  expect(visitStage(evening, at("2027-01-11T08:00:00"))).toBe("after");
  expect(visitStage(planned({ when: "" }), NOW)).toBe("open");
  expect(visitStage(emptyData(), NOW)).toBe("none");
});

test("after a visit the plan is put away with its line, and the limits stay for every visit", () => {
  const before = planned({ cant: "sleep there", leave: "the garage", offer: "alarms" });
  const monday = at("2027-01-11T08:00:00");
  let data = and(before, finishVisit(before, " Leave the garage alone ", monday));
  expect(hasPlan(visitPage(data))).toBe(false);
  expect(visitPage(data).cant).toBe("sleep there");
  expect(notesFromVisits(data)).toEqual([
    { on: "2027-01-10", together: "Breakfast", note: "Leave the garage alone" },
  ]);
  // Nothing to finish twice.
  expect(finishVisit(data, "again", monday)).toEqual([]);

  // The next one with nothing to say about it: the last line is still the one to read.
  data = and(data, saveVisitPage(data, { ...visitPage(data), when: "2027-01-24" }, monday));
  data = and(data, finishVisit(data, "", at("2027-01-25T08:00:00")));
  expect(notesFromVisits(data)).toHaveLength(1);
  expect(profileOf(data).pastVisits).toHaveLength(2);
});

test("a fight is close from the hour of the visit until the next evening", () => {
  const data = planned();
  const close = (now: string, d = data) => fightMayBeClose(d, at(now));
  expect(close("2027-01-09T20:00:00")).toBe(false);
  expect(close("2027-01-10T06:30:00")).toBe(false);
  expect(close("2027-01-10T12:50:00")).toBe(true);
  expect(close("2027-01-11T21:00:00")).toBe(true);
  expect(close("2027-01-12T08:00:00")).toBe(false);
  // With no part of the day, the morning doesn't open with it.
  const anyTime = planned({ part: "" });
  expect(close("2027-01-10T08:40:00", anyTime)).toBe(false);
  expect(close("2027-01-10T11:10:00", anyTime)).toBe(true);
  // Also when they have said how it went by then.
  const said = and(data, finishVisit(data, "", at("2027-01-10T18:30:00")));
  expect(close("2027-01-11T08:00:00", said)).toBe(true);
  expect(close("2027-01-12T08:00:00", said)).toBe(false);
});

test("it is close too for someone who read a page with no day on it, or was there lately", () => {
  const read = and(emptyData(), lookedAt(emptyData(), "visit", NOW));
  expect(fightMayBeClose(read, at("2027-01-10T12:50:00"))).toBe(true);
  expect(fightMayBeClose(read, at("2027-01-12T12:50:00"))).toBe(false);
  const fight = and(emptyData(), lookedAt(emptyData(), "fight", NOW));
  expect(fightMayBeClose(fight, at("2027-01-17T09:00:00"))).toBe(true);
  expect(fightMayBeClose(fight, at("2027-01-18T09:00:00"))).toBe(false);
  // Written down once a day.
  expect(lookedAt(fight, "fight", NOW)).toEqual([]);
});

describe("Today for someone who cares about them", () => {
  const days = [first, lesson(2)];
  const lead = (data: Data, now: string) => supporterPlan(data, at(now), days).lead;
  const rows = (data: Data, now: string) =>
    supporterPlan(data, at(now), days).rows.map((row) => row.kind);

  test("the visit leads on its day, then how it went, and otherwise the lesson", () => {
    const data = planned();
    expect(lead(data, "2027-01-09T09:00:00")).toMatchObject({ kind: "lesson", started: false });
    expect(rows(data, "2027-01-09T09:00:00")).toEqual(["visit", "say", "home", "showing"]);
    expect(lead(data, "2027-01-10T10:40:00")).toEqual({
      kind: "visit",
      when: "2027-01-10",
      isToday: true,
    });
    expect(rows(data, "2027-01-10T10:40:00")).toEqual([
      "fight",
      "lesson",
      "say",
      "home",
      "showing",
    ]);
    expect(lead(data, "2027-01-11T08:00:00")).toEqual({ kind: "after" });
    expect(lead(data, "2027-01-20T08:00:00").kind).toBe("lesson");
  });

  test("with today's lesson read, the next visit leads and the next lesson is a row", () => {
    const done = saveCard(emptyData(), first, 0, {}, NOW).map((change) =>
      change.collection === "course" && change.value
        ? { ...change, value: { ...change.value, completedAt: NOW } }
        : change,
    );
    const data = and(planned({ when: "2027-01-12" }), done);
    expect(lead(data, "2027-01-10T20:00:00")).toEqual({
      kind: "visit",
      when: "2027-01-12",
      isToday: false,
    });
    expect(rows(data, "2027-01-10T20:00:00")).toEqual(["next", "say", "home", "showing"]);
    // No day on it, or an old one: it asks for a day.
    const old = and(planned(), done);
    expect(supporterPlan(old, at("2027-01-30T09:00:00"), [first]).lead).toEqual({
      kind: "visit",
      when: null,
      isToday: false,
    });
  });
});

test("the numbers for their town: whole ones can be dialed, and 911 can't", () => {
  const town = { police: " (518) 555-0142 ", fire: "" };
  const data = and(emptyData(), saveTheirTown(emptyData(), town, NOW));
  expect(theirTown(data)).toEqual({ police: "(518) 555-0142", fire: "" });
  expect(dialable("(518) 555-0142")).toBe("5185550142");
  expect(dialable("+1 518 555 0142")).toBe("+15185550142");
  expect(["911", "", "555-0142"].map(dialable)).toEqual([null, null, null]);
});

test("a backup file keeps all of it, and one with a visit it can't read says it is damaged", () => {
  let data = planned();
  data = and(data, finishVisit(data, "Lunch was good", NOW));
  data = and(data, saveTheirTown(data, { police: "518-555-0142", fire: "" }, NOW));
  data = and(data, lookedAt(data, "fight", NOW));
  const read = parseBackup(JSON.stringify(exportData(data, NOW, "1")));
  expect(read.ok && read.backup.records.profile).toEqual([profileOf(data)]);

  const broken = and(data, [
    patchMain(data, "profile", { pastVisits: [{ on: "someday" } as never] }, NOW),
  ]);
  const said = parseBackup(JSON.stringify(exportData(broken, NOW, "1")));
  expect(said).toEqual({ ok: false, problem: "damaged" });
});

test("a backup says it has a page for a visit, only when there is something on it", () => {
  const has = (data: Data) => hasVisitWords(profileOf(data));
  const clean = and(emptyData(), saveVisitPage(emptyData(), EMPTY, NOW));
  expect(has(clean)).toBe(false);
  expect(has(planned())).toBe(true);
  expect(has(and(clean, saveTheirTown(clean, { police: "518-555-0100", fire: "" }, NOW)))).toBe(
    true,
  );
});
