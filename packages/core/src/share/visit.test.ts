import { applyChanges, emptyData, patchMain, profileOf } from "../data";
import { saveCard } from "../course";
import type { Lesson } from "../course";
import { exportData, parseBackup } from "../backup";
import { blankDay } from "../reflect/day";
import { putAway } from "../today/offered";
import type { Change, Data } from "../types";
import {
  anotherWeek,
  asksLiveTogether,
  changePart,
  dialable,
  fightMayBeClose,
  finishVisit,
  hasOtherPart,
  hasPlan,
  hasVisitPage,
  livesTogether,
  lookedAt,
  notesFromVisits,
  saveTheirTown,
  saveVisitAnswer,
  saveVisitPage,
  sayLiveTogether,
  supporterPlan,
  theirLookBack,
  theirTown,
  visitKey,
  visitPage,
  visitStage,
  visitWordsIn,
  weekFrom,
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

test("their own words go when they pick something else, and a time goes with its day", () => {
  const own = { ...EMPTY, offer: "own", offerOwn: "Fix the porch light", part: "evening" as const };
  expect(visitPage(and(emptyData(), saveVisitPage(emptyData(), own, NOW)))).toMatchObject({
    offerOwn: "Fix the porch light",
    part: "",
  });
  const other = { ...own, offer: "alarms", putDown: "own", putDownOwn: "Talk about the garage" };
  expect(visitPage(and(emptyData(), saveVisitPage(emptyData(), other, NOW)))).toMatchObject({
    offerOwn: "",
    putDownOwn: "Talk about the garage",
  });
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

test("an evening visit, or one with no time, is asked about the next day", () => {
  for (const part of ["evening", ""] as const) {
    const visit = planned({ part });
    expect(visitStage(visit, at("2027-01-10T21:00:00"))).toBe("today");
    expect(visitStage(visit, at("2027-01-11T08:00:00"))).toBe("after");
  }
});

test("a plan without a day waits for one", () => {
  expect(visitStage(planned({ when: "" }), NOW)).toBe("open");
  expect(visitStage(emptyData(), NOW)).toBe("none");
});

test("after a visit the plan is put away with its line, and the limits stay for every visit", () => {
  const before = planned({ cant: "sleep there", forMe: "A swim", offer: "alarms" });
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

describe("two people who live together", () => {
  const say = (data: Data, answer: "yes" | "no" | "skipped" | undefined, now = NOW) =>
    and(data, sayLiveTogether(data, answer, now));
  const here = and(emptyData(), changePart(emptyData(), "supporter", NOW));

  test("they are asked once, and can take the answer back", () => {
    expect(asksLiveTogether(here)).toBe(true);
    expect(asksLiveTogether(emptyData())).toBe(false);
    for (const answer of ["yes", "no", "skipped"] as const)
      expect(asksLiveTogether(say(here, answer))).toBe(false);
    expect(asksLiveTogether(say(say(here, "yes"), undefined))).toBe(true);
  });

  test("only a yes makes it their home too", () => {
    expect(livesTogether(say(here, "yes"))).toBe(true);
    for (const answer of ["no", "skipped", undefined] as const)
      expect(livesTogether(say(here, answer))).toBe(false);
  });

  test("one answer from a lesson is on the page, and the rest of it stays", () => {
    const data = say(planned(), "yes");
    const said = and(data, saveVisitAnswer(data, "forMe", "A swim", NOW));
    expect(visitPage(said)).toMatchObject({ together: "Breakfast", forMe: "A swim" });
  });

  test("their page is about a week: it has no day on it, and is asked about when the week is over", () => {
    // Written as if for a visit, before anybody asked.
    const data = say(planned(), "yes");
    expect(visitPage(data)).toMatchObject({ when: "", part: "", together: "Breakfast" });
    expect(weekFrom(data)).toBe("2027-01-10");
    const stage = (now: string) => visitStage(data, at(now));
    expect(stage("2027-01-10T21:00:00")).toBe("today");
    expect(stage("2027-01-16T21:00:00")).toBe("today");
    expect(stage("2027-01-17T08:00:00")).toBe("after");
    expect(stage("2027-01-25T08:00:00")).toBe("open");
    // The day is there again if it was a slip.
    expect(visitPage(say(data, "no")).when).toBe("2027-01-10");
  });

  test("a new week starts with what they write, with a lesson, or with the same page again", () => {
    const later = at("2027-01-19T09:00:00");
    const old = say(planned(), "yes");
    const page = { ...visitPage(old), together: "A film" };
    expect(weekFrom(and(old, saveVisitPage(old, page, later)))).toBe("2027-01-19");
    expect(weekFrom(and(old, anotherWeek(old, later)))).toBe("2027-01-19");
    const read = and(old, saveCard(old, first, 0, { together: "A walk" }, later));
    expect(weekFrom(read)).toBe("2027-01-19");
    // In the middle of a week, it stays the same one.
    const wednesday = at("2027-01-13T09:00:00");
    expect(weekFrom(and(old, saveVisitPage(old, page, wednesday)))).toBe("2027-01-10");
  });

  test("when it is over the plan goes, with its line, under the day it began", () => {
    const data = say(planned({ putDown: "argue" }), "yes");
    const done = and(data, finishVisit(data, "Out was good", at("2027-01-18T08:00:00")));
    expect(notesFromVisits(done)).toEqual([
      { on: "2027-01-10", together: "Breakfast", note: "Out was good" },
    ]);
    expect(visitStage(done, NOW)).toBe("none");
    expect(visitPage(done)).toEqual(EMPTY);
    expect(weekFrom(done)).toBe("");
  });

  test("reading the page says nothing about a fight, and the page about one does", () => {
    const data = say(planned(), "yes");
    const read = and(data, lookedAt(data, "visit", NOW));
    expect(fightMayBeClose(read, at("2027-01-10T12:50:00"))).toBe(false);
    const fight = and(read, lookedAt(read, "fight", NOW));
    expect(fightMayBeClose(fight, at("2027-01-12T12:50:00"))).toBe(true);
  });
});

test("changing to the other part loses nothing, and then there is a way across on Today", () => {
  expect(hasOtherPart(emptyData())).toBe(false);
  const helping = and(planned(), changePart(planned(), "supporter", NOW));
  expect(hasOtherPart(helping)).toBe(false);
  const own = and(helping, changePart(helping, "me", NOW));
  expect(hasOtherPart(own)).toBe(true);
  expect(visitPage(own)).toEqual(visitPage(helping));
  const both = and(own, [patchMain(own, "profile", { roadmap: ["reflect"] }, NOW)]);
  expect(hasOtherPart(and(both, changePart(both, "supporter", NOW)))).toBe(true);
});

describe("Today for someone who cares about them", () => {
  const days = [first, lesson(2)];
  const theirs = (page: Partial<VisitPage>, answer: "yes" | "no" = "no") => {
    const data = and(planned(page), changePart(planned(page), "supporter", NOW));
    return and(data, sayLiveTogether(data, answer, NOW));
  };
  const plan = (data: Data, now: string) => supporterPlan(data, at(now), days);
  const lead = (data: Data, now: string) => plan(data, now).lead;
  const rows = (data: Data, now: string) => plan(data, now).rows.map((row) => row.kind);

  test("it asks once whether they live together, and nothing is out of reach meanwhile", () => {
    const data = and(emptyData(), changePart(emptyData(), "supporter", NOW));
    expect(lead(data, "2027-01-09T09:00:00")).toEqual({ kind: "liveTogether" });
    // An empty page says nothing yet. One with a plan on it stays at hand.
    expect(rows(data, "2027-01-09T09:00:00")).toEqual(["lesson", "throwing", "say", "home"]);
    const withPlan = and(planned({}), changePart(planned({}), "supporter", NOW));
    expect(rows(withPlan, "2027-01-09T09:00:00")[0]).toBe("visit");
  });

  test("the visit leads on its day, then how it went, and otherwise the lesson", () => {
    const data = theirs({});
    expect(lead(data, "2027-01-09T09:00:00")).toMatchObject({ kind: "lesson", started: false });
    expect(rows(data, "2027-01-09T09:00:00")).toEqual(["visit", "throwing", "say", "home"]);
    expect(lead(data, "2027-01-10T10:40:00")).toEqual({
      kind: "visit",
      when: "2027-01-10",
      stage: "today",
    });
    expect(rows(data, "2027-01-10T10:40:00")).toEqual([
      "fight",
      "lesson",
      "throwing",
      "say",
      "home",
    ]);
    expect(lead(data, "2027-01-20T08:00:00").kind).toBe("lesson");
  });

  test("what they planned can be read all day, and while it asks how it went", () => {
    const data = theirs({});
    for (const now of ["2027-01-10T19:00:00", "2027-01-11T08:00:00"]) {
      expect(lead(data, now)).toEqual({ kind: "after" });
      expect(plan(data, now).rows).toContainEqual({
        kind: "visit",
        when: "2027-01-10",
        stage: "after",
      });
    }
  });

  test("a week stands beside the lesson for all of its days, and leads when there is none", () => {
    const data = theirs({}, "yes");
    expect(lead(data, "2027-01-12T09:00:00").kind).toBe("lesson");
    expect(rows(data, "2027-01-12T09:00:00")[0]).toBe("visit");
    expect(supporterPlan(data, at("2027-01-12T09:00:00"), []).lead).toEqual({
      kind: "visit",
      when: null,
      stage: "today",
    });
    expect(lead(data, "2027-01-17T09:00:00")).toEqual({ kind: "after" });
  });

  test("with today's lesson read, their page leads and the next lesson is a row", () => {
    const done = saveCard(emptyData(), first, 0, {}, NOW).filter((c) => c.collection === "course");
    const finished = done.map((change) =>
      change.collection === "course" && change.value
        ? { ...change, value: { ...change.value, completedAt: NOW } }
        : change,
    );
    const data = and(theirs({ when: "2027-01-12" }), finished);
    expect(lead(data, "2027-01-10T15:00:00")).toEqual({
      kind: "visit",
      when: "2027-01-12",
      stage: "coming",
    });
    expect(rows(data, "2027-01-10T15:00:00")).toEqual(["next", "throwing", "say", "home"]);
    // No day on it, or an old one: it asks for a day.
    const old = and(theirs({}), finished);
    expect(supporterPlan(old, at("2027-01-30T09:00:00"), [first]).lead).toEqual({
      kind: "visit",
      when: null,
      stage: "open",
    });
  });

  test("their look-back is offered in the evening until it is written, and goes for a week", () => {
    const data = theirs({}, "yes");
    const evening = at("2027-01-12T20:00:00");
    expect(theirLookBack(data, at("2027-01-12T15:00:00"))).toBeNull();
    expect(theirLookBack(data, evening)).toBe("2027-01-12");
    // After midnight it is still that day.
    expect(theirLookBack(data, at("2027-01-13T01:20:00"))).toBe("2027-01-12");
    const written = { ...data, reflections: { "2027-01-12": { id: "2027-01-12" } as never } };
    expect(theirLookBack(written, evening)).toBeNull();
    const action = {
      kind: "lookBack",
      route: "/reflect/2027-01-12",
      date: "2027-01-12",
      started: false,
    } as const;
    const away = and(data, putAway(data, action, evening));
    expect(theirLookBack(away, at("2027-01-18T20:00:00"))).toBeNull();
    expect(theirLookBack(away, at("2027-01-19T20:00:00"))).toBe("2027-01-19");
  });

  test("the look-back leads in the evening, but for how a visit went, and its days are a row", () => {
    const at8 = (data: Data) => plan(data, "2027-01-12T20:00:00");
    const data = theirs({}, "yes");
    expect(at8(data).lead).toEqual({ kind: "lookBack", date: "2027-01-12" });
    expect(at8(data).rows.map((row) => row.kind)).toContain("lesson");
    const visit = at8(theirs({ when: "2027-01-12" }));
    expect(visit.lead).toEqual({ kind: "after" });
    expect(visit.rows).toContainEqual({ kind: "lookBack", date: "2027-01-12" });
    const day = { ...blankDay("2027-01-12"), createdAt: NOW, updatedAt: NOW };
    const written = { ...data, reflections: { [day.id]: day } };
    expect(at8(written).lead.kind).toBe("lesson");
    expect(at8(written).rows.at(-1)).toEqual({ kind: "days" });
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
  data = and(data, sayLiveTogether(data, "yes", NOW));
  const read = parseBackup(JSON.stringify(exportData(data, NOW, "1")));
  expect(read.ok && read.backup.records.profile).toEqual([profileOf(data)]);

  const broken = and(data, [
    patchMain(data, "profile", { pastVisits: [{ on: "someday" } as never] }, NOW),
  ]);
  const said = parseBackup(JSON.stringify(exportData(broken, NOW, "1")));
  expect(said).toEqual({ ok: false, problem: "damaged" });
});

test("a backup says what is in it of theirs, and nothing that isn't", () => {
  const has = (data: Data) => visitWordsIn(profileOf(data));
  const clean = and(emptyData(), saveVisitPage(emptyData(), EMPTY, NOW));
  expect(has(clean)).toEqual({ page: false, after: false, numbers: false });
  expect(has(planned())).toEqual({ page: true, after: false, numbers: false });
  expect(has(and(clean, saveTheirTown(clean, { police: "518-555-0100", fire: "" }, NOW)))).toEqual({
    page: false,
    after: false,
    numbers: true,
  });
  const before = and(clean, [
    patchMain(
      clean,
      "profile",
      { pastVisits: [{ on: "2026-01-09", together: "Lunch", note: "" }] },
      NOW,
    ),
  ]);
  expect(has(before)).toEqual({ page: false, after: true, numbers: false });
});
