import { applyChanges, DEFAULT_PROFILE, emptyData, list, put } from "../data";
import type { Data, PauseAnswer, PauseQuestionId, PauseRecord } from "../types";
import {
  answerEndedUp,
  asksRoute,
  canContinuePause,
  newPauseDraft,
  parsePrice,
  pauseBack,
  pauseHelp,
  pauseInFull,
  pauseNext,
  pauseProgress,
  pauseStep,
  pauseSteps,
  pauseToChoice,
  priceUnclear,
  resolveWaiting,
  routeOf,
  savePause,
  suggestVerdict,
  thingToAskAbout,
  waitDates,
  waitingAt,
  waitingList,
  waitLonger,
} from ".";
import type { PauseDraft } from ".";
import { draftReflection } from "../reflect";
import { addOwnWords } from "../reframes";
import { addDays, DAY_MS } from "../time";

const NOW = new Date("2027-01-05T15:00:00").getTime();
const LATER = NOW + 60_000;
const TODAY = "2027-01-05";

const reached = jest.fn();
jest.mock("../glade", () => ({
  ...jest.requireActual<object>("../glade"),
  rewardPractice: (data: Data) => {
    reached(Object.keys(data.pauses).length);
    return [];
  },
}));
beforeEach(() => reached.mockClear());

const walk = (draft: PauseDraft) => {
  const seen = [pauseStep(draft)];
  let d = draft;
  while (pauseStep(d) !== "done") {
    d = pauseNext(d);
    seen.push(pauseStep(d));
  }
  return seen;
};
const NEEDED = { useSoon: "yes", whereLive: "yes", alreadyHave: "no" } as const;

test("quick is one question and the choice, and the question can stay open", () => {
  const draft = newPauseDraft(NOW, "a");
  expect(walk(draft)).toEqual(["spot", "choice", "done"]);
  expect(canContinuePause(draft, TODAY, "spot")).toBe(true);
  expect(canContinuePause(draft, TODAY, "choice")).toBe(false);
});

test("full adds the questions, the pull, the thoughts and the ride", () => {
  const draft: PauseDraft = {
    ...newPauseDraft(NOW, "a", { length: "full" }),
    answers: { useSoon: "no", getLater: "yes" },
  };
  expect(walk(draft)).toEqual([
    "item",
    "spot",
    "questions",
    "verdict",
    "urge",
    "reframes",
    "ride",
    "urgeAgain",
    "choice",
    "done",
  ]);
  expect(pauseSteps({ ...draft, urgeBefore: 2 })).not.toContain("ride");
  expect(pauseSteps({ ...draft, urgeBefore: 3 })).toContain("ride");
});

test("nothing is said about fewer than two clear answers", () => {
  const draft = newPauseDraft(NOW, "a", { length: "full" });
  expect(walk(draft)).not.toContain("verdict");
  const some = (answers: PauseDraft["answers"]) => walk({ ...draft, answers });
  expect(some({ whereLive: "no" })).not.toContain("verdict");
  expect(some({ whereLive: "no", useSoon: "unsure", getLater: "unsure" })).not.toContain("verdict");
  expect(some({ whereLive: "no", useSoon: "yes" })).toContain("verdict");
  const chosen: PauseDraft = {
    ...draft,
    trail: ["item", "spot", "questions", "urge", "choice"],
    outcome: "left",
  };
  expect(savePause(emptyData(), chosen, NOW)[0]?.value).toMatchObject({ verdict: null });
});

test("a needed thing goes straight to the choice, unless they say otherwise", () => {
  const draft = { ...newPauseDraft(NOW, "a", { length: "full" }), answers: NEEDED };
  expect(walk(draft)).toEqual(["item", "spot", "questions", "verdict", "choice", "done"]);
  expect(pauseSteps({ ...draft, verdict: "between" })).toContain("reframes");
  expect(pauseSteps({ ...draft, answers: {}, verdict: "needed" })).not.toContain("reframes");
});

test("the choice is one step away from anywhere, and Back returns to where they were", () => {
  let d = pauseNext(pauseNext(newPauseDraft(NOW, "a", { length: "full" })));
  expect(pauseStep(d)).toBe("questions");
  d = pauseToChoice(d);
  expect(pauseStep(d)).toBe("choice");
  expect(pauseStep(pauseBack(d))).toBe("questions");
  expect(pauseStep(pauseBack(newPauseDraft(NOW, "a")))).toBe("spot");
});

test("quick opens up into full without asking the same thing twice or losing the way made", () => {
  const start: PauseDraft = { ...newPauseDraft(NOW, "a"), answers: { whereLive: "no" } };
  const quick = pauseNext(start);
  expect(pauseStep(quick)).toBe("choice");
  let d = pauseInFull(quick);
  expect(pauseStep(d)).toBe("item");
  expect(d).toMatchObject({ answers: { whereLive: "no" }, length: "full" });
  const part = () => pauseProgress(d).at / pauseProgress(d).of;
  const seen = [pauseStep(d)];
  let before = 0;
  while (pauseStep(d) !== "choice") {
    expect(part()).toBeGreaterThan(before);
    before = part();
    // An answer can add the verdict. The bar stands still for that, and never goes back.
    if (pauseStep(d) === "questions") d = { ...d, answers: { ...d.answers, useSoon: "no" } };
    expect(part()).toBeGreaterThanOrEqual(before);
    d = pauseNext(d);
    seen.push(pauseStep(d));
  }
  expect(seen).not.toContain("spot");
  expect(seen).toContain("verdict");
  expect(pauseProgress(d)).toEqual({ at: 9, of: 9 });
  // Back is still the way they came, all the way to the first question.
  while (d.trail.length > 1) d = pauseBack(d);
  expect(pauseStep(d)).toBe("spot");
});

test("a change of answer never strands them on a step that has gone", () => {
  let d = newPauseDraft(NOW, "a", { length: "full" });
  for (let i = 0; i < 5; i++) d = pauseNext(d);
  expect(pauseStep(d)).toBe("ride");
  d = pauseToChoice({ ...d, urgeBefore: 1 });
  expect(pauseStep(pauseBack(d))).toBe("reframes");
  const { at, of } = pauseProgress(pauseNext(d));
  expect(at).toBe(of);
});

test("a practice trip has no waiting to do and is saved as one", () => {
  const trip = newPauseDraft(NOW, "a", { length: "trip", place: "thrift" });
  expect(walk(trip)).toEqual(["trip", "urge", "ride", "urgeAgain", "choice", "done"]);
  const [change] = savePause(emptyData(), { ...trip, outcome: "left" }, NOW);
  expect(change?.value).toMatchObject({ practiceTrip: true, place: "thrift", route: "bought" });
});

test.each<[string, Partial<Record<PauseQuestionId, PauseAnswer>>, string]>([
  ["nothing answered", {}, "between"],
  ["a use, a place and no double", NEEDED, "needed"],
  [
    "medicine that could be had later and helps no goal",
    { ...NEEDED, getLater: "yes", helpsGoal: "no" },
    "needed",
  ],
  ["a use and a place, but one at home", { ...NEEDED, alreadyHave: "yes" }, "between"],
  ["no place and one at home", { whereLive: "no", alreadyHave: "yes" }, "notNeeded"],
  ["one answer against", { useSoon: "no" }, "between"],
  ["now or never is not a reason to take it", { getLater: "no", whereLive: "yes" }, "between"],
  [
    "unsure of everything",
    { useSoon: "unsure", whereLive: "unsure", alreadyHave: "unsure" },
    "between",
  ],
])("the suggestion: %s", (_name, answers, verdict) => {
  expect(suggestVerdict(answers).verdict).toBe(verdict);
});

test("reasons match the suggestion", () => {
  expect(suggestVerdict(NEEDED).reasons).toEqual(["useSoon", "hasSpot", "noneLikeIt"]);
  expect(suggestVerdict({ whereLive: "no", useSoon: "yes" }).reasons).toEqual([
    "useSoon",
    "noSpot",
  ]);
});

test("everything they answered is said back, the ones that point the other way too", () => {
  const against = suggestVerdict({
    useSoon: "yes",
    whereLive: "no",
    alreadyHave: "yes",
    getLater: "no",
  });
  expect(against).toEqual({
    verdict: "notNeeded",
    reasons: ["useSoon", "haveOne", "noSpot", "cantGetLater"],
  });
  expect(suggestVerdict({ ...NEEDED, helpsGoal: "no" })).toMatchObject({
    verdict: "needed",
    reasons: expect.arrayContaining(["useSoon", "hasSpot", "notGoal"]) as unknown,
  });
});

test("over the choices: their rule, their answer, their hope, what a Pause showed; two at most", () => {
  const at = (data: Data, patch: Partial<PauseDraft> = {}) =>
    pauseHelp(data, { ...newPauseDraft(NOW, "a"), ...patch }, TODAY).map((h) => h.kind);
  const no = { answers: { whereLive: "no" } } as const;
  let data = emptyData();
  expect(at(data)).toEqual([]);
  expect(at(data, no)).toEqual(["spot"]);
  const eased = {
    ...newPauseDraft(NOW, "b"),
    urgeBefore: 8,
    urgeAfter: 3,
    outcome: "left",
  } as const;
  data = applyChanges(data, savePause(data, eased, NOW));
  expect(at(data, no)).toEqual(["spot", "before"]);
  data = applyChanges(data, [put("profile", { ...DEFAULT_PROFILE, id: "main", why: "My sister" })]);
  expect(at(data, no)).toEqual(["spot", "hope"]);
  const rule = (id: string, text: string) =>
    addOwnWords(data, { id, kind: "rule", text }, NOW + Object.keys(data.ownWords).length);
  data = applyChanges(data, rule("r1", "The let-go pile leaves on Fridays"));
  expect(at(data, no)).toEqual(["spot", "hope"]);
  data = applyChanges(data, rule("r2", "Nothing comes home the day I first see it."));
  expect(at(data, no)).toEqual(["rule", "spot"]);
  expect(at(data)).toEqual(["rule", "hope"]);

  // A thing they need is not argued with, and a trip is over by then.
  const needed = { answers: NEEDED, length: "full" } as const;
  expect(at(data, { ...needed, trail: ["verdict", "choice"] })).toEqual([]);
  expect(at(data, { ...no, length: "trip" })).toEqual([]);
});

test("leaving, waiting and taking are saved and rewarded alike", () => {
  const draft = pauseToChoice({ ...newPauseDraft(NOW, "a"), item: " Lamp " });
  const outcomes = [
    { ...draft, outcome: "left" as const },
    { ...draft, outcome: "waiting" as const, waitUntil: "2027-01-06" },
    { ...draft, outcome: "took" as const },
  ];
  for (const d of outcomes) {
    expect(canContinuePause(d, TODAY)).toBe(true);
    const changes = savePause(emptyData(), d, NOW);
    expect(changes).toHaveLength(1);
    expect(changes[0]?.value).toMatchObject({ item: "Lamp", journalDate: "2027-01-05" });
  }
  // The rewards see the data with this Pause in it, whatever was chosen.
  expect(reached.mock.calls).toEqual([[1], [1], [1]]);
});

test("nothing is saved before a choice, and a wait needs a day that isn't over", () => {
  const draft = newPauseDraft(NOW, "a");
  expect(savePause(emptyData(), draft, NOW)).toEqual([]);
  const can = (waitUntil: string | null, today = TODAY) =>
    canContinuePause({ ...draft, outcome: "waiting", waitUntil }, today, "choice");
  const { tomorrow } = waitDates(TODAY);
  expect([null, "", "2027-02-31"].map((d) => can(d))).toEqual([false, false, false]);
  expect(can(TODAY)).toBe(true);
  expect(can(tomorrow)).toBe(true);
  // Kept half-finished, and opened again a month later: that day has gone by.
  expect(can(tomorrow, "2027-02-05")).toBe(false);
});

test("tomorrow is suggested only where the thing will still be there", () => {
  expect(waitingAt("shop")).toMatchObject({ suggested: "tomorrow", mayBeGone: false });
  for (const place of ["curbside", "freeTable", "thrift", null] as const) {
    expect(waitingAt(place)).toMatchObject({ suggested: null, mayBeGone: true });
    expect(waitingAt(place).days).toContain("today");
  }
});

test("at 2 am it is still the evening before, for the record and for tomorrow", () => {
  const night = new Date("2027-01-06T02:00:00").getTime();
  const draft = { ...newPauseDraft(night, "a"), outcome: "left" as const };
  expect(savePause(emptyData(), draft, night)[0]?.value).toMatchObject({ journalDate: TODAY });
});

test("saving the same draft again corrects one record", () => {
  const draft = { ...newPauseDraft(NOW, "a"), outcome: "took" as const };
  const once = applyChanges(emptyData(), savePause(emptyData(), draft, NOW));
  const twice = applyChanges(once, savePause(once, { ...draft, outcome: "left" }, LATER));
  expect(list(twice, "pauses")).toHaveLength(1);
  expect(list(twice, "pauses")[0]).toMatchObject({
    outcome: "left",
    createdAt: NOW,
    updatedAt: LATER,
  });
});

test("the record says what was asked, and does not make up the rest", () => {
  const quick = { ...newPauseDraft(NOW, "a"), homeSpot: "Hall table", outcome: "left" as const };
  const [skipped] = savePause(emptyData(), quick, NOW);
  expect(skipped?.value).toMatchObject({
    placeSkipped: true,
    place: "other",
    verdict: null,
    verdictChanged: false,
    answers: { whereLive: "yes" },
  });
  const full = { ...quick, length: "full" as const, place: "curbside" as const };
  const [changed] = savePause(emptyData(), { ...full, verdict: "needed" }, NOW);
  expect(changed?.value).toMatchObject({ route: "found", verdict: "needed", verdictChanged: true });
  expect(changed?.value).not.toHaveProperty("placeSkipped");
  const [seen] = savePause(
    emptyData(),
    { ...full, trail: ["item", "spot", "questions", "verdict", "choice"] },
    NOW,
  );
  expect(seen?.value).toMatchObject({ verdict: "between", verdictChanged: false });
});

test("how it came in follows the place, and is asked where the place does not say", () => {
  expect(asksRoute({ place: "shop" })).toBe(false);
  expect(asksRoute({ place: "online" })).toBe(true);
  expect(routeOf({ place: "online", route: null })).toBe("bought");
  expect(routeOf({ place: "online", route: "free" })).toBe("free");
  // An answer given before they changed the place does not follow them to the curb.
  expect(routeOf({ place: "curbside", route: "gift" })).toBe("found");
  expect(routeOf({ place: null, route: "gift" })).toBe("gift");
});

test("the waiting list puts due things first and lets go of them once decided", () => {
  let data = emptyData();
  const add = (entropy: string, waitUntil: string) => {
    const draft = { ...newPauseDraft(NOW, entropy), item: entropy, outcome: "waiting" as const };
    data = applyChanges(data, savePause(data, { ...draft, waitUntil }, NOW));
    return draft.id;
  };
  add("kite", "2027-01-20");
  const lamp = add("lamp", "2027-01-06");
  const names = (today: string) =>
    waitingList(data, today).map((w) => `${w.pause.item}${w.due ? " due" : ""}`);
  expect(names("2027-01-06")).toEqual(["lamp due", "kite"]);

  data = applyChanges(data, waitLonger(data, lamp, "2027-02-01", LATER));
  expect(names("2027-01-06")).toEqual(["kite", "lamp"]);

  data = applyChanges(data, resolveWaiting(data, lamp, "took", LATER));
  expect(names("2027-02-01")).toEqual(["kite due"]);
  expect(data.pauses[lamp]).toMatchObject({ outcome: "waiting", waitResult: "took" });
  expect(resolveWaiting(data, "nobody", "left", LATER)).toEqual([]);
  // A second tap a day later does not move the day it was decided; a change of mind does.
  expect(resolveWaiting(data, lamp, "took", LATER + 1)).toEqual([]);
  expect(resolveWaiting(data, lamp, "left", LATER + 1)).toHaveLength(1);
});

test("a week later it asks once where a thing without a spot ended up", () => {
  const took = (patch: Partial<PauseDraft> = {}): Data => {
    const draft: PauseDraft = {
      ...newPauseDraft(NOW, "saw"),
      item: "table saw",
      answers: { whereLive: "no" },
      outcome: "took",
      ...patch,
    };
    return applyChanges(emptyData(), savePause(emptyData(), draft, NOW));
  };
  const asked = (data: Data, days: number) => thingToAskAbout(data, addDays(TODAY, days))?.item;
  const data = took();
  expect([0, 6, 7, 28, 29].map((n) => asked(data, n))).toEqual([
    undefined,
    undefined,
    "table saw",
    "table saw",
    undefined,
  ]);
  expect(asked(took({ answers: { whereLive: "yes" } }), 7)).toBeUndefined();
  expect(asked(took({ answers: {} }), 7)).toBeUndefined();
  expect(asked(took({ outcome: "left" }), 7)).toBeUndefined();

  const [id = ""] = Object.keys(data.pauses);
  for (const answer of ["hasPlace", "notYet", "leftAgain", "skipped"] as const) {
    const after = applyChanges(data, answerEndedUp(data, id, answer, NOW + 7 * DAY_MS));
    expect(asked(after, 8)).toBeUndefined();
    expect(after.pauses[id]).toMatchObject({ endedUp: answer, outcome: "took" });
  }
});

test("answering it doesn't bring the thing in a second time", () => {
  const draft: PauseDraft = {
    ...newPauseDraft(NOW, "saw"),
    item: "table saw",
    answers: { whereLive: "no" },
    outcome: "waiting",
    waitUntil: "2027-01-06",
  };
  let data = applyChanges(emptyData(), savePause(emptyData(), draft, NOW));
  data = applyChanges(data, resolveWaiting(data, draft.id, "took", NOW + DAY_MS));
  expect(thingToAskAbout(data, "2027-01-12")).toBeNull();
  expect(thingToAskAbout(data, "2027-01-13")?.id).toBe(draft.id);
  const later = NOW + 8 * DAY_MS;
  data = applyChanges(data, answerEndedUp(data, draft.id, "notYet", later));
  expect(draftReflection(data, "2027-01-13", later).cameIn).toEqual([]);
  // A change of mind about taking it is a new day again.
  data = applyChanges(data, resolveWaiting(data, draft.id, "left", later));
  expect((data.pauses[draft.id] as PauseRecord).decidedOn).toBeUndefined();
});

test("prices are read the way people type them", () => {
  expect(parsePrice("$1,250.50")).toBe(1250.5);
  expect(parsePrice(" 4 ")).toBe(4);
  expect(parsePrice(".50")).toBe(0.5);
  expect(parsePrice("12,50")).toBeNull();
  expect(parsePrice("")).toBeNull();
  expect(parsePrice("about ten")).toBeNull();
  expect(parsePrice("about 10 dollars")).toBe(10);
  expect(parsePrice("2 for 5")).toBeNull();
  const typed = (priceTyped: string) => priceUnclear({ priceTyped, price: null });
  expect(["", "  ", "12.50", "abc", "2 for 5"].map(typed)).toEqual([
    false,
    false,
    false,
    true,
    true,
  ]);
});
