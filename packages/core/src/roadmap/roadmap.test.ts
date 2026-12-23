import { applyChanges, emptyData, patchMain, profileOf, put, settingsOf } from "../data";
import { addDays } from "../time";
import type { Data, HabitKey, PauseRecord, Reflection } from "../types";
import {
  answerRoadmapSuggestion,
  buildRoadmap,
  canContinue,
  finishOnramp,
  firstTryResult,
  HABITS,
  isLastOnrampStep,
  keepOnramp,
  moveHabit,
  newOnramp,
  onrampBack,
  onrampNext,
  onrampSkip,
  openOnramp,
  reorderRoadmap,
  roadmapOf,
  stepsFor,
  suggestRoadmapChange,
} from ".";
import type { OnrampDraft } from ".";

const NOW = new Date("2027-01-05T19:00:00").getTime();
const TODAY = "2027-01-05";
const habits = (a: Partial<Parameters<typeof buildRoadmap>[0]>) =>
  buildRoadmap({ sticking: {}, safety: {}, ...a }).map((s) => s.habit);
const me = (patch: Partial<OnrampDraft> = {}): OnrampDraft => ({
  ...newOnramp(),
  audience: "me",
  ...patch,
});

describe("the roadmap", () => {
  test("puts the biggest sticking point first and always has all five habits", () => {
    expect(
      buildRoadmap({ sticking: { deciding: "often", incoming: "sometimes" }, safety: {} }),
    ).toEqual([
      { habit: "sort", reason: "deciding" },
      { habit: "pause", reason: "incoming" },
      { habit: "reflect", reason: "next" },
      { habit: "place", reason: "next" },
      { habit: "safe", reason: "next" },
    ]);
    expect(habits({})).toEqual([...HABITS]);
  });

  test("safety wins a tie, and a real danger wins outright", () => {
    expect(habits({ sticking: { incoming: "often", gettingAround: "often" } })[0]).toBe("safe");
    expect(
      buildRoadmap({
        sticking: { incoming: "often", gettingAround: "sometimes" },
        safety: { exits: "problem" },
      })[0],
    ).toEqual({ habit: "safe", reason: "safetyAnswer" });
  });

  test("can be put in any order by hand, and a broken order is ignored", () => {
    expect(moveHabit(HABITS, "sort", -1)).toEqual(["reflect", "sort", "pause", "place", "safe"]);
    expect(moveHabit(HABITS, "reflect", -1)).toEqual([...HABITS]);
    const order: HabitKey[] = ["safe", "place", "sort", "pause", "reflect"];
    const d = applyChanges(emptyData(), reorderRoadmap(emptyData(), order, NOW));
    expect(roadmapOf(d).map((s) => s.habit)).toEqual(order);
    expect(reorderRoadmap(emptyData(), ["safe", "safe", "sort", "pause", "reflect"], NOW)).toEqual(
      [],
    );
  });
});

describe("the first run", () => {
  test("a supporter has two steps and no roadmap", () => {
    const draft = onrampNext({ ...newOnramp(), audience: "supporter" });
    expect(stepsFor(draft)).toEqual(["who", "about"]);
    expect(isLastOnrampStep(draft)).toBe(true);
    const d = applyChanges(emptyData(), finishOnramp(emptyData(), draft, NOW));
    expect(profileOf(d)).toMatchObject({ audience: "supporter", roadmap: [], onrampDoneAt: NOW });
    expect(d.rooms).toEqual({});
  });

  test("every step but the first can be skipped, and the reminder is asked last", () => {
    let draft = newOnramp();
    expect(canContinue(draft)).toBe(false);
    expect(onrampSkip(draft)).toBe(draft);
    draft = onrampNext({ ...draft, audience: "me" });
    const seen = [draft.step];
    while (!isLastOnrampStep(draft)) seen.push((draft = onrampSkip(draft)).step);
    expect(seen).toEqual([
      "about",
      "wishes",
      "room",
      "comesIn",
      "sticking",
      "tryGuess",
      "roadmap",
      "reminder",
    ]);
    const d = applyChanges(emptyData(), finishOnramp(emptyData(), draft, NOW));
    expect(profileOf(d).roadmap).toEqual([...HABITS]);
    expect(d.sorts).toEqual({});
    expect(d.settings).toEqual({});
  });

  test("the safety check appears when getting around is hard", () => {
    expect(stepsFor(me({ sticking: { gettingAround: "rarely" } }))).not.toContain("safety");
    expect(stepsFor(me({ sticking: { gettingAround: "sometimes" } }))).toContain("safety");
  });

  test("the small try grows step by step, and can be left or walked back", () => {
    const guess = { thing: "Receipt", decision: null, end: null, startedAt: NOW, endedAt: null };
    let draft = me({ step: "tryGuess", firstTry: { ...guess, predicted: 6 } });
    draft = onrampNext(draft);
    expect(draft.step).toBe("tryDecide");
    expect(onrampSkip(draft)).toMatchObject({ step: "roadmap", firstTry: null });
    draft = onrampNext({ ...draft, firstTry: { ...draft.firstTry!, decision: "keep" } });
    expect(onrampSkip(draft).step).toBe("roadmap");
    draft = onrampNext({ ...draft, firstTry: { ...draft.firstTry!, end: 2 } });
    expect(draft.step).toBe("tryResult");
    expect(firstTryResult(draft)).toBe("easier");
    expect(onrampBack(draft).step).toBe("tryRate");
  });

  test("everything they said is saved, and finishing twice makes nothing twice", () => {
    const draft = me({
      step: "reminder",
      values: ["Cook a real meal"],
      room: { kind: "kitchen", name: "Kitchen", purpose: " Cook at the stove " },
      acquires: ["free"],
      sticking: { gettingAround: "often" },
      safety: { exits: "problem" },
      firstTry: {
        thing: "Receipt",
        predicted: 6,
        decision: "letGo",
        end: 2,
        startedAt: NOW - 90_000,
        endedAt: NOW,
      },
      reminder: "20:00",
    });
    const once = applyChanges(emptyData(), finishOnramp(emptyData(), draft, NOW));
    const twice = applyChanges(once, finishOnramp(once, draft, NOW + 5000));
    for (const d of [once, twice]) {
      expect(profileOf(d)).toMatchObject({
        why: "Cook a real meal",
        acquires: ["free"],
        onrampDoneAt: NOW,
        acknowledgedAt: NOW,
        answers: { gettingAround: "often" },
      });
      expect(roadmapOf(d)[0]).toEqual({ habit: "safe", reason: "safetyAnswer" });
      expect(Object.values(d.rooms)).toEqual([
        expect.objectContaining({ id: profileOf(d).firstRoomId, purpose: "Cook at the stove" }),
      ]);
      expect(Object.values(d.sorts)).toEqual([
        expect.objectContaining({ firstTry: true, predicted: 6, end: 2, actualSeconds: 90 }),
      ]);
      expect(settingsOf(d).reminder).toMatchObject({ on: true, time: "20:00" });
    }
  });

  test("closing half-way keeps the draft, and finishing clears it", () => {
    const draft = me({ step: "room", values: ["Eat at the table"] });
    const kept = applyChanges(emptyData(), keepOnramp(emptyData(), draft, NOW));
    expect(openOnramp(kept)).toEqual(draft);
    expect(profileOf(kept).onrampDoneAt).toBeNull();
    const done = applyChanges(kept, finishOnramp(kept, draft, NOW));
    expect(openOnramp(done)).toEqual(newOnramp());
    const broken = applyChanges(kept, [
      patchMain(kept, "profile", { answers: { onrampDraft: "{" } }, NOW),
    ]);
    expect(openOnramp(broken)).toEqual(newOnramp());
  });
});

describe("suggesting a change", () => {
  const start = (roadmap: HabitKey[], daysAgo = 30): Data =>
    applyChanges(emptyData(), [
      patchMain(
        emptyData(),
        "profile",
        { roadmap, onrampDoneAt: NOW - daysAgo * 86_400_000 },
        NOW - daysAgo * 86_400_000,
      ),
    ]);
  const stamps = { createdAt: 1, updatedAt: 1 };
  const cameIn = (d: Data, dates: string[]) =>
    applyChanges(
      d,
      dates.map((id) =>
        put("reflections", { id, ...stamps, cameIn: [{}] } as unknown as Reflection),
      ),
    );
  const dates = (n: number, step = 1) =>
    Array.from({ length: n }, (_, i) => addDays(TODAY, -i * step));
  const all: HabitKey[] = ["sort", "pause", "place", "safe", "reflect"];

  test("nothing to go on, or still settling in, means no suggestion", () => {
    expect(suggestRoadmapChange(start(all), TODAY)).toBeNull();
    expect(suggestRoadmapChange(cameIn(start(all, 10), dates(5)), TODAY)).toBeNull();
    expect(suggestRoadmapChange(emptyData(), TODAY)).toBeNull();
  });

  test("one suggestion from their notes, then quiet for a month whichever way they answer", () => {
    const d = cameIn(start(all), dates(4));
    const s = suggestRoadmapChange(d, TODAY)!;
    expect(s).toEqual({ habit: "pause", reason: "cameIn" });
    const yes = applyChanges(d, answerRoadmapSuggestion(d, s, true, NOW));
    const no = applyChanges(d, answerRoadmapSuggestion(d, s, false, NOW));
    expect(profileOf(yes).roadmap).toEqual(["pause", "sort", "place", "safe", "reflect"]);
    expect(profileOf(no).roadmap).toEqual(all);
    expect(suggestRoadmapChange(no, TODAY)).toBeNull();
    expect(suggestRoadmapChange(cameIn(no, ["2027-02-02"]), "2027-02-02")).toBeNull();
    const later = cameIn(no, ["2027-01-30", "2027-01-31", "2027-02-01", "2027-02-02"]);
    expect(suggestRoadmapChange(later, "2027-02-02")).toEqual(s);
  });

  test("nothing is suggested when the roadmap already starts there", () => {
    expect(
      suggestRoadmapChange(
        cameIn(start(["pause", "sort", "place", "safe", "reflect"]), dates(4)),
        TODAY,
      ),
    ).toBeNull();
  });

  test("a home that isn't safe comes before anything else", () => {
    let d = cameIn(start(all), dates(4));
    d = applyChanges(d, [patchMain(d, "safety", { answers: { exits: "problem" } }, NOW)]);
    expect(suggestRoadmapChange(d, TODAY)?.habit).toBe("safe");
  });

  test("a habit they had settled comes back into focus if they say yes", () => {
    let d = cameIn(start(["pause", "sort", "place", "safe", "reflect"]), dates(4));
    d = applyChanges(d, [patchMain(d, "profile", { settled: ["pause"] }, NOW)]);
    const s = suggestRoadmapChange(d, TODAY)!;
    expect(s.habit).toBe("pause");
    d = applyChanges(d, answerRoadmapSuggestion(d, s, true, NOW));
    expect(profileOf(d)).toMatchObject({ settled: [] });
  });

  test("things with no spot to live in point to giving them a home", () => {
    const pauses = dates(3).map((journalDate, i) =>
      put("pauses", {
        id: `p${i}`,
        ...stamps,
        journalDate,
        answers: { whereLive: "no" },
      } as PauseRecord),
    );
    expect(suggestRoadmapChange(applyChanges(start(all), pauses), TODAY)).toEqual({
      habit: "place",
      reason: "noSpot",
    });
  });
});
