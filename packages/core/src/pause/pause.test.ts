import { applyChanges, DEFAULT_PROFILE, emptyData, list, patchMain, put } from "../data";
import type { Data, PauseAnswer, PauseQuestionId, PauseRecord, Place, Room } from "../types";
import {
  asksRoute,
  canContinuePause,
  decidedOn,
  newPauseDraft,
  parsePrice,
  pauseBack,
  pauseHelp,
  pauseInFull,
  pauseNext,
  pauseProgress,
  pauseStep,
  pauseToChoice,
  planToMakeRoom,
  dropMakeRoom,
  laterToday,
  mayBeGone,
  nameWaiting,
  needsRoom,
  pauseTalk,
  pauseVerdict,
  priceUnclear,
  questionsLeft,
  resolveWaiting,
  routeOf,
  saidThen,
  savePause,
  suggestVerdict,
  waitingAt,
  waitingList,
  waitLonger,
} from ".";
import type { PauseDraft } from ".";
import { draftReflection } from "../reflect";
import { addOwnWords, deleteOwnWords } from "../reframes";
import { DAY_MS } from "../time";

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
  expect(pauseProgress(draft)).toBeNull();
  expect(canContinuePause(draft, TODAY, "spot")).toBe(true);
  expect(canContinuePause(draft, TODAY, "choice")).toBe(false);
});

test("thinking it through stops at the choice; the pull is there for who still wants it", () => {
  let d: PauseDraft = {
    ...newPauseDraft(NOW, "a", { length: "full" }),
    answers: { useSoon: "no", getLater: "yes" },
  };
  expect(walk(d)).toEqual(["item", "questions", "choice", "done"]);
  d = pauseTalk(pauseNext(pauseNext(d)));
  expect(walk(d)).toEqual(["urge", "reframes", "ride", "urgeAgain", "choice", "done"]);
  // Little pull has nothing to ride out.
  expect(walk({ ...d, urgeBefore: 2 })).toEqual(["urge", "reframes", "choice", "done"]);
  expect(walk({ ...d, urgeBefore: 3 })).toContain("ride");
  expect(pauseTalk(d)).toBe(d);
});

test("the count of pages stays what it was, whatever they answer", () => {
  const counts = (draft: PauseDraft) => {
    const seen: string[] = [];
    for (let d = draft; pauseStep(d) !== "done"; d = pauseNext(d)) {
      const { at, of } = pauseProgress(d)!;
      seen.push(`${at}/${of}`);
    }
    return seen;
  };
  const full = newPauseDraft(NOW, "a", { length: "full" });
  for (const answers of [{}, NEEDED, { useSoon: "no", whereLive: "no" } as const])
    expect(counts({ ...full, answers })).toEqual(["1/3", "2/3", "3/3"]);
  const talk = pauseTalk(pauseToChoice(full));
  expect(counts(talk)).toEqual(["1/5", "2/5", "3/5", "4/5", "5/5"]);
  expect(counts({ ...talk, urgeBefore: 1 })).toEqual(["1/5", "2/5", "5/5"]);
});

test("what the answers add up to stands over the choice, from two clear ones on", () => {
  const draft = pauseToChoice(newPauseDraft(NOW, "a", { length: "full" }));
  const told = (answers: PauseDraft["answers"], patch: Partial<PauseDraft> = {}) =>
    pauseVerdict({ ...draft, answers, ...patch })?.verdict ?? null;
  expect(told({})).toBeNull();
  expect(told({ whereLive: "no" })).toBeNull();
  expect(told({ whereLive: "no", useSoon: "unsure", getLater: "unsure" })).toBeNull();
  // What it is for them isn't something to weigh.
  expect(told({ whereLive: "no", replacesLost: "yes" })).toBeNull();
  expect(told({ whereLive: "no", useSoon: "yes" })).toBe("between");
  expect(told(NEEDED)).toBe("needed");
  expect(told(NEEDED, { length: "quick" })).toBeNull();
  const saved = (d: PauseDraft) => savePause(emptyData(), { ...d, outcome: "left" }, NOW)[0]?.value;
  expect(saved(draft)).toMatchObject({ verdict: null });
  expect(saved({ ...draft, answers: NEEDED })).toMatchObject({ verdict: "needed" });
});

test("the choice is one step away from anywhere, and Back returns to where they were", () => {
  let d = pauseNext(newPauseDraft(NOW, "a", { length: "full" }));
  expect(pauseStep(d)).toBe("questions");
  d = pauseToChoice(d);
  expect(pauseStep(d)).toBe("choice");
  expect(pauseStep(pauseBack(d))).toBe("questions");
  expect(pauseStep(pauseBack(newPauseDraft(NOW, "a")))).toBe("spot");
});

test("quick opens up into full without asking the same thing twice, and Back is the way they came", () => {
  const start: PauseDraft = { ...newPauseDraft(NOW, "a"), answers: { whereLive: "no" } };
  let d = pauseInFull(pauseNext(start));
  expect(d).toMatchObject({ answers: { whereLive: "no" }, length: "full" });
  expect(pauseStep(d)).toBe("item");
  expect(questionsLeft(d)).not.toContain("whereLive");
  expect(questionsLeft(newPauseDraft(NOW, "a", { length: "full" }))).toContain("whereLive");
  // Left open on the first page, it is asked here, and stays here once it is answered.
  const open = pauseInFull(newPauseDraft(NOW, "a"));
  expect(questionsLeft({ ...open, answers: { whereLive: "yes" } })).toContain("whereLive");
  expect(pauseBack({ ...open, item: "Kettle" })).toMatchObject({
    length: "quick",
    trail: ["spot"],
    item: "Kettle",
  });
  d = pauseNext(pauseTalk(pauseNext(pauseNext(d))));
  const back: string[] = [];
  for (; d.trail.length > 1; d = pauseBack(d)) back.push(`${pauseStep(d)} ${d.length} ${d.talk}`);
  expect(back).toEqual([
    "reframes full true",
    "urge full true",
    "choice full false",
    "questions full false",
    "item full false",
    "choice quick false",
  ]);
  expect(d).toMatchObject({ length: "quick", trail: ["spot"] });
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
  // All their answers are on the page then, so none of them is said twice.
  expect(at(data, { ...no, length: "full" })).toEqual(["rule", "spot"]);
  const told = { whereLive: "no", useSoon: "no" } as const;
  expect(at(data, { length: "full", answers: told })).toEqual(["rule"]);
  // An emptied home has a spot for everything. What it stands in for comes first there.
  const back = { answers: { whereLive: "yes", replacesLost: "yes" } } as const;
  expect(at(data, back)).toEqual(["rule", "lost"]);
  // And their hope isn't set against it, on either way.
  data = applyChanges(data, deleteOwnWords(data, "r2"));
  expect(at(data, back)).toEqual(["lost"]);
  expect(at(data, { length: "full", answers: { ...told, replacesLost: "yes" } })).toEqual([]);
  expect(at(data, needed)).toEqual([]);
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
  const tomorrow = "2027-01-06";
  expect([null, "", "2027-02-31"].map((d) => can(d))).toEqual([false, false, false]);
  expect(can(TODAY)).toBe(true);
  expect(can(tomorrow)).toBe(true);
  // Kept half-finished, and opened again a month later: that day has gone by.
  expect(can(tomorrow, "2027-02-05")).toBe(false);
});

test("tomorrow is suggested only where the thing will still be there", () => {
  const at = (place: Place | null, now = NOW) => waitingAt(emptyData(), place, now);
  const days = (place: Place | null, now = NOW) => at(place, now).days.map((d) => d.day);
  expect(at("shop").suggested).toBe("tomorrow");
  expect(days("shop")).toEqual(["tomorrow", "week"]);
  // A free post, somebody's offer and a yard sale are the first to go.
  for (const place of ["post", "person", "curbside", "freeTable", "thrift", null] as const) {
    expect(mayBeGone(place)).toBe(true);
    expect(at(place).suggested).toBeNull();
    expect(days(place)).toContain("today");
  }
  expect(days("post")).toContain("week");
  expect(days("curbside")).not.toContain("week");
});

test("later today is this evening, never the minute after, and not at bedtime", () => {
  const data = emptyData();
  const at = (time: string, d = data) => {
    const from = laterToday(d, new Date(`2027-01-05T${time}:00`).getTime());
    return from && new Date(from).toTimeString().slice(0, 5);
  };
  expect(["09:00", "14:00", "17:00", "20:00"].map((t) => at(t))).toEqual([
    "18:00",
    "18:00",
    "19:00",
    "22:00",
  ]);
  expect(["20:01", "23:30", "01:00"].map((t) => at(t))).toEqual([null, null, null]);
  const reminder = { on: true, time: "16:30", weekdays: [] };
  const early = applyChanges(data, [patchMain(data, "settings", { reminder }, NOW)]);
  expect(at("09:00", early)).toBe("16:30");

  const [tonight] = waitingAt(data, "post", NOW).days;
  const draft = { ...newPauseDraft(NOW, "sofa"), outcome: "waiting" as const, ...tonight };
  const saved = applyChanges(data, savePause(data, draft, NOW));
  const due = (now: number) => waitingList(saved, now)[0]?.due;
  expect(due(NOW + 60_000)).toBe(false);
  expect(due(new Date("2027-01-05T18:00:00").getTime())).toBe(true);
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
  const [named] = savePause(emptyData(), full, NOW);
  expect(named?.value).toMatchObject({ route: "found" });
  expect(named?.value).not.toHaveProperty("placeSkipped");
});

test("how it came in follows the place, and is asked where the place does not say", () => {
  expect(asksRoute({ place: "shop" })).toBe(false);
  expect(asksRoute({ place: "online" })).toBe(false);
  expect(asksRoute({ place: "post" })).toBe(true);
  expect(routeOf({ place: "post", route: null })).toBe("free");
  expect(routeOf({ place: "post", route: null, price: 40 })).toBe("bought");
  expect(routeOf({ place: "post", route: "gift", price: 40 })).toBe("gift");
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
    waitingList(data, new Date(`${today}T09:00:00`).getTime()).map(
      (w) => `${w.pause.item}${w.due ? " due" : ""}`,
    );
  expect(names("2027-01-06")).toEqual(["lamp due", "kite"]);

  data = applyChanges(
    data,
    waitLonger(data, lamp, { waitUntil: "2027-02-01", waitFrom: null }, LATER),
  );
  expect(names("2027-01-06")).toEqual(["kite", "lamp"]);

  data = applyChanges(data, resolveWaiting(data, lamp, "took", LATER));
  expect(names("2027-02-01")).toEqual(["kite due"]);
  expect(data.pauses[lamp]).toMatchObject({ outcome: "waiting", waitResult: "took" });
  expect(resolveWaiting(data, "nobody", "left", LATER)).toEqual([]);
  // A second tap a day later does not move the day it was decided; a change of mind does.
  expect(resolveWaiting(data, lamp, "took", LATER + 1)).toEqual([]);
  expect(resolveWaiting(data, lamp, "left", LATER + 1)).toHaveLength(1);
});

test("a thing that waits can get its name and its place later, and says back what they said", () => {
  const draft: PauseDraft = {
    ...newPauseDraft(NOW, "a"),
    answers: { whereLive: "no" },
    messageToSelf: " Fourteen is enough ",
    outcome: "waiting",
    waitUntil: "2027-01-06",
  };
  const data = applyChanges(emptyData(), savePause(emptyData(), draft, NOW));
  const before = data.pauses[draft.id]!;
  expect(saidThen(before)).toEqual({ reasons: ["noSpot"], words: "Fourteen is enough" });
  const named = (item: string, place: Place | null) =>
    applyChanges(data, nameWaiting(data, draft.id, { item, place }, LATER)).pauses[draft.id]!;
  expect(named(" Sofa ", null)).toEqual({ ...before, item: "Sofa", updatedAt: LATER });
  expect(named("Sofa", "curbside")).toMatchObject({ place: "curbside", route: "found" });
  expect(named("Sofa", "curbside")).not.toHaveProperty("placeSkipped");
  expect(nameWaiting(data, draft.id, { item: "", place: null }, LATER)).toEqual([]);
});

test("what has to leave first goes on the plan for tomorrow, and can be taken off it", () => {
  const draft: PauseDraft = {
    ...newPauseDraft(NOW, "chair"),
    item: "Chair",
    answers: { whereLive: "no" },
    outcome: "took",
  };
  let data = applyChanges(emptyData(), savePause(emptyData(), draft, NOW));
  const saved = () => data.pauses[draft.id]!;
  expect(needsRoom(saved())).toBe(true);
  expect(needsRoom({ ...saved(), answers: {} })).toBe(false);
  expect(planToMakeRoom(data, draft.id, "  ", LATER)).toEqual([]);
  data = applyChanges(data, planToMakeRoom(data, draft.id, " The loose chair ", LATER));
  const letGoPlan = { way: null, when: "2027-01-06", done: false };
  const plan = { letGoWhat: "The loose chair", letGoPlan };
  expect(saved()).toMatchObject(plan);
  // Its name is asked on the same page, and that saves the record again.
  data = applyChanges(data, savePause(data, { ...draft, item: "Oak chair" }, LATER));
  expect(saved()).toMatchObject({ item: "Oak chair", ...plan });
  data = applyChanges(data, dropMakeRoom(data, draft.id, LATER));
  expect(saved()).not.toHaveProperty("letGoPlan");
});

test("what the room is for comes before their hope, where the thing would live there", () => {
  const data = applyChanges(emptyData(), [
    put("profile", { ...DEFAULT_PROFILE, id: "main", why: "Have my sister over" }),
    put("rooms", {
      id: "k",
      createdAt: 1,
      name: "Kitchen",
      purpose: "Cook at the stove",
      archived: false,
    } as Room),
  ]);
  const shown = (homeSpot: string) =>
    pauseHelp(data, { ...newPauseDraft(NOW, "a"), homeSpot }, TODAY).at(-1);
  expect(shown("kitchen shelf, left side")).toMatchObject({ kind: "purpose", room: "Kitchen" });
  expect(shown("By the front door")).toEqual({ kind: "hope", text: "Have my sister over" });
  expect(shown("In the kitchenette")).toMatchObject({ kind: "hope" });
});

test("a note made on it later doesn't bring the thing in a second time", () => {
  const draft: PauseDraft = {
    ...newPauseDraft(NOW, "saw"),
    item: "table saw",
    outcome: "waiting",
    waitUntil: "2027-01-06",
  };
  let data = applyChanges(emptyData(), savePause(emptyData(), draft, NOW));
  data = applyChanges(data, resolveWaiting(data, draft.id, "took", NOW + DAY_MS));
  const saved = () => data.pauses[draft.id] as PauseRecord;
  expect(decidedOn(saved())).toBe("2027-01-06");
  const later = NOW + 8 * DAY_MS;
  // What Today writes when it asks where the thing ended up.
  const note = { endedUp: "notYet", decidedOn: "2027-01-06", updatedAt: later } as const;
  data = applyChanges(data, [put("pauses", { ...saved(), ...note })]);
  expect(decidedOn(saved())).toBe("2027-01-06");
  expect(draftReflection(data, "2027-01-13", later).cameIn).toEqual([]);
  // A change of mind about taking it is a new day again.
  data = applyChanges(data, resolveWaiting(data, draft.id, "left", later));
  expect(saved().decidedOn).toBeUndefined();
});

test("prices are read the way people type them", () => {
  expect(parsePrice("$1,250.50")).toBe(1250.5);
  expect(parsePrice(" 4 ")).toBe(4);
  expect(parsePrice(".50")).toBe(0.5);
  expect(parsePrice("12,50")).toBe(12.5);
  expect(parsePrice("1.250,50")).toBe(1250.5);
  expect(parsePrice("1,250")).toBe(1250);
  expect(["-3", "-$3", "$ -3.50"].map(parsePrice)).toEqual([null, null, null]);
  expect(parsePrice("")).toBeNull();
  expect(parsePrice("about ten")).toBeNull();
  expect(parsePrice("about 10 dollars")).toBe(10);
  expect(parsePrice("2 for 5")).toBeNull();
  const typed = (priceTyped: string) => priceUnclear({ priceTyped });
  expect(["", "  ", "12,50", "abc", "-3"].map(typed)).toEqual([false, false, false, true, true]);
});
