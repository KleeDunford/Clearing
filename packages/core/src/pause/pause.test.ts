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
  howMuchWaits,
  isOnline,
  markRuleOffered,
  priceUnclear,
  resolveWaiting,
  routeOf,
  ruleToOffer,
  saidThen,
  savePause,
  suggestVerdict,
  waitingAt,
  waitingList,
  waitLonger,
  whatsWaiting,
} from ".";
import type { PauseDraft } from ".";
import { draftReflection } from "../reflect";
import { createMaybeBox } from "../maybe";
import { addOwnWords, deleteOwnWords, saveOneThing } from "../reframes";
import { answerLeaving, leavingPlanOf, moveLeaving } from "../sort";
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

/** The longer way, with a price on the thing. */
const inFull = (patch: Partial<PauseDraft> = {}, data = emptyData()) =>
  pauseInFull(data, { ...newPauseDraft(NOW, "a"), ...patch });
const ROOMS = (...purposes: string[]) =>
  applyChanges(
    emptyData(),
    purposes.map((purpose, i) =>
      put("rooms", {
        ...{ id: `r${i}`, createdAt: i, name: `Room ${i}`, purpose, archived: false },
      } as Room),
    ),
  );

test("a few more questions: one on each page, about money where it costs any", () => {
  const all = ["whereLive", "alreadyHave", "useSoon", "getLater"];
  expect(walk(inFull())).toEqual(["item", ...all, "choice", "done"]);
  // Answered on the first page, it isn't asked again.
  const said = { answers: { whereLive: "no" } } as const;
  expect(walk(inFull(said))).not.toContain("whereLive");
  for (const costs of [{ price: 89 }, { place: "online" }, { place: "shop" }] as const) {
    expect(walk(inFull(costs))).toContain("canPay");
    expect(walk(inFull(costs))).not.toContain("getLater");
  }
  for (const free of [{ place: "curbside" }, { place: "person" }, {}] as const)
    expect(walk(inFull(free))).not.toContain("canPay");
});

test("whether it helps with a room is asked about one they know the name of", () => {
  const steps = (data: Data, patch: Partial<PauseDraft> = {}) =>
    walk({ ...inFull({}, data), ...patch }).slice(4, -2);
  expect(steps(emptyData())).toEqual(["getLater"]);
  expect(steps(ROOMS("Cook a real meal"))).toEqual(["getLater", "helpsGoal"]);
  expect(inFull({}, ROOMS("Cook a real meal")).roomId).toBe("r0");
  const two = ROOMS("Cook a real meal", "Sleep in the bed");
  expect(steps(two, { roomId: "r1" })).toEqual(["getLater", "whichRoom", "helpsGoal"]);
  // None of them: then nothing is asked about one.
  expect(steps(two)).toEqual(["getLater", "whichRoom"]);
  // A room that isn't for anything yet has nothing to help with.
  expect(steps(ROOMS(""))).toEqual(["getLater"]);
});

test("thinking a bit longer is about the pull itself, and ends at the same choice", () => {
  const d = pauseTalk(pauseToChoice(inFull()));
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
  const steps = ["1/6", "2/6", "3/6", "4/6", "5/6", "6/6"];
  for (const patch of [{}, { price: 12 }, { place: "curbside" }] as const)
    expect(counts({ ...inFull(), ...patch })).toEqual(steps);
  const two = ROOMS("Cook", "Sleep");
  expect(counts({ ...inFull({}, two), roomId: "r0" }).at(-1)).toBe("8/8");
  expect(counts(inFull({}, two)).slice(-2)).toEqual(["6/8", "8/8"]);
  // A second bar that begins again would look like losing the way.
  expect(pauseProgress(pauseTalk(pauseToChoice(inFull())))).toBeNull();
});

test("what the answers lean to stands over the choice, from two clear ones on", () => {
  const draft = pauseToChoice(inFull());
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
  let d = pauseNext(inFull());
  expect(pauseStep(d)).toBe("whereLive");
  d = pauseToChoice(d);
  expect(pauseStep(d)).toBe("choice");
  expect(pauseStep(pauseBack(d))).toBe("whereLive");
  expect(pauseStep(pauseBack(newPauseDraft(NOW, "a")))).toBe("spot");
});

test("a few more questions keep every answer, and Back is the way they came", () => {
  const start: PauseDraft = { ...newPauseDraft(NOW, "a"), answers: { whereLive: "no" } };
  let d = inFull(pauseNext(start));
  expect(d).toMatchObject({ answers: { whereLive: "no" }, length: "full" });
  expect(pauseStep(d)).toBe("item");
  // Straight from the first page, that is where Back goes, with what they typed.
  expect(pauseBack({ ...inFull(), item: "Kettle" })).toMatchObject({
    length: "quick",
    trail: ["spot"],
    item: "Kettle",
  });
  d = pauseNext(pauseTalk(pauseToChoice(pauseNext(d))));
  const back: string[] = [];
  for (; d.trail.length > 1; d = pauseBack(d)) back.push(`${pauseStep(d)} ${d.length} ${d.talk}`);
  expect(back).toEqual([
    "reframes full true",
    "urge full true",
    "choice full false",
    "alreadyHave full false",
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
  ["the same, and they can get one later", { ...NEEDED, getLater: "yes" }, "needed"],
  [
    "the same, and two answers against it",
    { ...NEEDED, getLater: "yes", helpsGoal: "no" },
    "between",
  ],
  ["a use and a place, but one at home", { ...NEEDED, alreadyHave: "yes" }, "between"],
  ["they would have to borrow for it", { ...NEEDED, helpsGoal: "yes", canPay: "no" }, "between"],
  ["that they can pay for it is no reason to", { canPay: "yes", alreadyHave: "no" }, "between"],
  ["no place and one at home", { whereLive: "no", alreadyHave: "yes" }, "notNeeded"],
  ["one answer against", { useSoon: "no" }, "between"],
  ["now or never is not a reason to take it", { getLater: "no", whereLive: "yes" }, "between"],
  [
    "a use for it, and nowhere to put it",
    { whereLive: "no", alreadyHave: "no", useSoon: "yes", getLater: "no", helpsGoal: "no" },
    "between",
  ],
  [
    "unsure of everything",
    { useSoon: "unsure", whereLive: "unsure", alreadyHave: "unsure" },
    "between",
  ],
])("which way it leans: %s", (_name, answers, verdict) => {
  expect(suggestVerdict(answers).verdict).toBe(verdict);
});

test("what stands under a side agrees with it, and with neither side all of it is said back", () => {
  expect(suggestVerdict({ ...NEEDED, getLater: "yes" }).reasons).toEqual([
    "useSoon",
    "hasSpot",
    "noneLikeIt",
  ]);
  expect(
    suggestVerdict({ useSoon: "yes", whereLive: "no", alreadyHave: "yes", helpsGoal: "no" }),
  ).toEqual({ verdict: "notNeeded", reasons: ["haveOne", "noSpot", "notGoal"], bothWays: false });
  expect(suggestVerdict({ useSoon: "yes", whereLive: "no", getLater: "no" })).toEqual({
    verdict: "between",
    reasons: ["useSoon", "noSpot", "cantGetLater"],
    bothWays: true,
  });
  // One side alone, and too little of it: that isn't "both ways".
  expect(suggestVerdict({ alreadyHave: "no", canPay: "yes" }).bothWays).toBe(false);
});

test("it is online once they say so, or when the last two were", () => {
  const add = (data: Data, id: string, place: Place | null) => {
    const draft = { ...newPauseDraft(NOW + Object.keys(data.pauses).length, id), place };
    return applyChanges(data, savePause(data, { ...draft, outcome: "left" }, NOW));
  };
  let data = add(emptyData(), "a", "online");
  expect(isOnline(data, { place: "online" })).toBe(true);
  expect(isOnline(data, { place: null })).toBe(false);
  data = add(data, "b", "online");
  expect(isOnline(data, { place: null })).toBe(true);
  // What they say counts for more, and one they said nothing about counts for nothing.
  expect(isOnline(data, { place: "curbside" })).toBe(false);
  expect(isOnline(add(data, "c", null), { place: null })).toBe(true);
  expect(isOnline(add(data, "c", "shop"), { place: null })).toBe(false);
});

test("the second time online, one rule is offered, once, and none to who has one", () => {
  let data = emptyData();
  const add = (id: string, place: Place, at = NOW) => {
    const draft = { ...newPauseDraft(at, id), place, outcome: "waiting" as const };
    data = applyChanges(data, savePause(data, { ...draft, waitUntil: "2027-01-08" }, at));
    return ruleToOffer(data, draft.id);
  };
  expect(add("a", "online")).toBeNull();
  expect(add("b", "online")).toBe("online");
  const before = data;
  data = applyChanges(data, markRuleOffered(data, "online", NOW));
  expect(add("c", "online")).toBeNull();
  // A rule of their own about it is better than one of the app's.
  const mine = { id: "r", kind: "rule", text: "I take my card out of the online stores" } as const;
  data = applyChanges(before, addOwnWords(before, mine, NOW));
  expect(add("c", "online")).toBeNull();
  // The one they make comes up the next time, before one that they have had for longer.
  const rules = { r1: "Nothing comes home the day I first see it.", r2: "It waits in the cart." };
  data = applyChanges(before, [
    ...addOwnWords(before, { id: "r1", kind: "rule", text: rules.r1 }, NOW - DAY_MS),
    ...addOwnWords(before, { id: "r2", kind: "rule", text: rules.r2 }, NOW + 1),
  ]);
  const next = { ...newPauseDraft(NOW + DAY_MS, "next"), place: "thrift" as const };
  expect(pauseHelp(data, next, TODAY)[0]).toMatchObject({ kind: "rule", text: rules.r2 });
  // Late at night, wherever it was.
  data = emptyData();
  const night = new Date("2027-01-05T23:20:00").getTime();
  expect(add("d", "curbside", night)).toBeNull();
  expect(add("e", "shop", night + DAY_MS)).toBe("night");
});

test("over the choices: their rule, their hope, their answer, what a Pause showed; two at most", () => {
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
  expect(at(data, no)).toEqual(["hope", "spot"]);
  const rule = (id: string, text: string) =>
    addOwnWords(data, { id, kind: "rule", text }, NOW + Object.keys(data.ownWords).length);
  data = applyChanges(data, rule("r1", "The let-go pile leaves on Fridays"));
  expect(at(data, no)).toEqual(["hope", "spot"]);
  data = applyChanges(data, rule("r2", "Nothing comes home the day I first see it."));
  expect(at(data, no)).toEqual(["rule", "hope"]);

  // Whichever way their answers lean, their hope stands there too.
  const told = { whereLive: "no", useSoon: "no" } as const;
  expect(at(data, { answers: NEEDED, length: "full" })).toEqual(["rule", "hope"]);
  expect(at(data, { answers: told, length: "full" })).toEqual(["rule", "hope"]);
  // Once in a run. Their rule still holds the second time.
  const again = { trail: ["spot", "choice", "item", "choice"] } as Partial<PauseDraft>;
  expect(at(data, { answers: told, length: "full", ...again })).toEqual(["rule"]);

  // An emptied home has a spot for everything. What it stands in for comes first there.
  const back = { answers: { whereLive: "yes", replacesLost: "yes" } } as const;
  expect(at(data, back)).toEqual(["rule", "lost"]);
  // And their hope isn't set against it, on either way.
  data = applyChanges(data, deleteOwnWords(data, "r2"));
  expect(at(data, back)).toEqual(["lost"]);
  expect(at(data, { length: "full", answers: { ...told, replacesLost: "yes" } })).toEqual([]);
  expect(at(data, { ...no, length: "trip" })).toEqual([]);
});

test("everything that waits is on one page: to decide, on its way out, and the Maybe boxes", () => {
  let data = emptyData();
  expect(howMuchWaits(data, NOW)).toBe(0);
  const draft = { ...newPauseDraft(NOW, "boots"), outcome: "waiting" as const };
  data = applyChanges(data, savePause(data, { ...draft, waitUntil: "2027-01-06" }, NOW));
  const plan = { way: "return", when: "2027-01-09" } as const;
  const dress = { id: "dress", what: "The dress", goes: "letGo", plan, belief: "paid" } as const;
  data = applyChanges(data, saveOneThing(data, dress, NOW));
  const box = { id: "box", label: "Cables", where: "", revisitOn: "2027-02-05" };
  data = applyChanges(data, createMaybeBox(data, box, NOW));
  const all = whatsWaiting(data, NOW);
  expect(all.toDecide.map((w) => w.pause.id)).toEqual([draft.id]);
  expect(all.leaving).toMatchObject([{ from: "sort", id: "dress", what: "The dress", plan }]);
  expect(all.boxes.map((b) => b.id)).toEqual(["box"]);
  expect(howMuchWaits(data, NOW)).toBe(3);

  // Any of what is leaving can be given another day there. "Not today" doesn't follow it.
  const dressRef = { from: "sort", id: "dress" } as const;
  data = applyChanges(data, answerLeaving(data, dressRef, "tomorrow", NOW));
  data = applyChanges(data, moveLeaving(data, dressRef, "2027-01-12", NOW));
  // Another day is an answer for today.
  expect(leavingPlanOf(data, dressRef)).toEqual({
    ...{ way: "return", when: "2027-01-12", done: false, notToday: TODAY },
  });
  data = applyChanges(data, moveLeaving(data, dressRef, "2027-01-01", NOW));
  expect(leavingPlanOf(data, dressRef)?.when).toBe(TODAY);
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
  // Late at night tomorrow is the first day there is.
  const late = new Date("2027-01-05T23:30:00").getTime();
  expect(at("curbside", late)).toMatchObject({
    suggested: "tomorrow",
    days: [{ day: "tomorrow" }],
  });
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
    pauseHelp(data, { ...newPauseDraft(NOW, "a"), homeSpot }, TODAY)[0];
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
