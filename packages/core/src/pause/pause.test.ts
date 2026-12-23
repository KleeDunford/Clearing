import { applyChanges, emptyData, list } from "../data";
import type { Data, PauseAnswer, PauseQuestionId } from "../types";
import {
  asksRoute,
  canContinuePause,
  newPauseDraft,
  parsePrice,
  pauseBack,
  pauseInFull,
  pauseNext,
  pauseProgress,
  pauseStep,
  pauseSteps,
  pauseToChoice,
  resolveWaiting,
  savePause,
  suggestVerdict,
  waitDates,
  waitingList,
  waitLonger,
} from ".";
import type { PauseDraft } from ".";

const NOW = new Date("2027-01-05T15:00:00").getTime();
const LATER = NOW + 60_000;

const reached = jest.fn();
jest.mock("../glade", () => ({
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

test("quick is three short steps, and none of them has to be answered", () => {
  const draft = newPauseDraft(NOW, "a");
  expect(walk(draft)).toEqual(["item", "spot", "choice", "done"]);
  expect(canContinuePause(draft, "item")).toBe(true);
  expect(canContinuePause(draft, "spot")).toBe(true);
  expect(canContinuePause(draft, "choice")).toBe(false);
});

test("full adds the questions, the pull, the thoughts and the ride", () => {
  const draft = newPauseDraft(NOW, "a", { length: "full" });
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
  expect(pauseStep(pauseBack(newPauseDraft(NOW, "a")))).toBe("item");
});

test("quick can open up into full at the first step they have not seen, keeping answers", () => {
  const start = { ...newPauseDraft(NOW, "a"), item: "Lamp", homeSpot: "Hall table" };
  const full = pauseInFull(pauseToChoice(pauseNext(start)));
  expect(pauseStep(full)).toBe("questions");
  expect(full).toMatchObject({ item: "Lamp", homeSpot: "Hall table", length: "full" });
  expect(pauseStep(pauseInFull(pauseToChoice(start)))).toBe("spot");
  expect(pauseStep(pauseInFull(start))).toBe("item");
});

test("a change of answer never strands them on a step that has gone", () => {
  let d = newPauseDraft(NOW, "a", { length: "full" });
  for (let i = 0; i < 6; i++) d = pauseNext(d);
  expect(pauseStep(d)).toBe("ride");
  d = pauseToChoice({ ...d, urgeBefore: 1 });
  expect(pauseStep(pauseBack(d))).toBe("reframes");
  expect(pauseProgress(d)).toBeGreaterThan(0.5);
  expect(pauseProgress(pauseNext(d))).toBe(1);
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

test("leaving, waiting and taking are saved and rewarded alike", () => {
  const draft = pauseToChoice({ ...newPauseDraft(NOW, "a"), item: " Lamp " });
  const outcomes = [
    { ...draft, outcome: "left" as const },
    { ...draft, outcome: "waiting" as const, waitUntil: "2027-01-06" },
    { ...draft, outcome: "took" as const },
  ];
  for (const d of outcomes) {
    expect(canContinuePause(d)).toBe(true);
    const changes = savePause(emptyData(), d, NOW);
    expect(changes).toHaveLength(1);
    expect(changes[0]?.value).toMatchObject({ item: "Lamp", journalDate: "2027-01-05" });
  }
  // The rewards see the data with this Pause in it, whatever was chosen.
  expect(reached.mock.calls).toEqual([[1], [1], [1]]);
});

test("nothing is saved before a choice, and a wait needs a day after today", () => {
  const draft = newPauseDraft(NOW, "a");
  expect(savePause(emptyData(), draft, NOW)).toEqual([]);
  const wait = { ...draft, outcome: "waiting" as const };
  expect(canContinuePause({ ...wait, waitUntil: null }, "choice")).toBe(false);
  expect(canContinuePause({ ...wait, waitUntil: "2027-01-05" }, "choice")).toBe(false);
  expect(canContinuePause({ ...wait, waitUntil: waitDates("2027-01-05").tomorrow }, "choice")).toBe(
    true,
  );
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
  expect(asksRoute({ place: "shop" })).toBe(false);
  expect(asksRoute({ place: "other" })).toBe(true);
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
});

test("prices are read the way people type them", () => {
  expect(parsePrice("$1,250.50")).toBe(1250.5);
  expect(parsePrice(" 4 ")).toBe(4);
  expect(parsePrice("")).toBeNull();
  expect(parsePrice("about ten")).toBeNull();
});
