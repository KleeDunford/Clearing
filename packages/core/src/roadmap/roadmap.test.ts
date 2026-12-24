import { applyChanges, emptyData, patchMain, profileOf, put, safetyOf } from "../data";
import { openLetter } from "../safety";
import { asksLiveTogether, livesTogether } from "../share";
import { addDays } from "../time";
import type { Data, HabitKey, PauseRecord, Reflection, SortSession } from "../types";
import {
  answerRoadmapSuggestion,
  buildRoadmap,
  canContinue,
  canSkip,
  finishOnramp,
  firstTryResult,
  HABITS,
  isLastOnrampStep,
  keepOnramp,
  moveHabit,
  newOnramp,
  onrampBack,
  onrampNext,
  onrampProgress,
  onrampSkip,
  onrampStarted,
  openOnramp,
  reorderRoadmap,
  roadmapOf,
  STICKING_POINTS,
  stopOnramp,
  suggestRoadmapChange,
} from ".";
import type { FirstTry, OnrampDraft } from ".";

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

  test("only an answer about safety puts safety first, not everything being hard", () => {
    const often = Object.fromEntries(STICKING_POINTS.map((p) => [p, "often" as const]));
    expect(habits({ sticking: often })).toEqual(["pause", "sort", "place", "reflect", "safe"]);
    expect(habits({ sticking: { gettingAround: "often", incoming: "sometimes" } })[0]).toBe("safe");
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
  test("a supporter says whether they live together, and has no order of habits", () => {
    const together = onrampNext({ ...newOnramp(), audience: "supporter" });
    expect([together.step, canContinue(together)]).toEqual(["together", false]);
    const finish = (draft: OnrampDraft) => {
      expect(isLastOnrampStep(draft)).toBe(true);
      return applyChanges(emptyData(), finishOnramp(emptyData(), draft, NOW));
    };
    const d = finish(onrampNext({ ...together, together: "yes" }));
    expect(profileOf(d)).toMatchObject({ audience: "supporter", roadmap: [], onrampDoneAt: NOW });
    expect(d.rooms).toEqual({});
    expect([livesTogether(d), asksLiveTogether(d)]).toEqual([true, false]);
    // Skipped, it isn't asked again. Left before it was asked, Today asks.
    expect(asksLiveTogether(finish(onrampSkip(together)))).toBe(false);
    const left = applyChanges(emptyData(), stopOnramp(emptyData(), together, NOW));
    expect(asksLiveTogether(left)).toBe(true);
  });

  test("with a letter it asks who it is from, its day and the way out, and nothing else", () => {
    let draft = me({ step: "hope", values: ["Cook a real meal"], hasLetter: true });
    expect(canContinue(draft)).toBe(true);
    draft = onrampNext(draft);
    expect([draft.step, canContinue(draft), onrampProgress(draft)]).toEqual([
      "letter",
      false,
      { at: 3, of: 4 },
    ]);
    const finish = (last: OnrampDraft) =>
      applyChanges(emptyData(), finishOnramp(emptyData(), last, NOW));
    const day = "2027-01-29";
    const said = onrampNext({ ...draft, letter: { from: "landlord", has: "yes", day } });
    expect([said.step, isLastOnrampStep(said)]).toEqual(["safety", true]);
    const d = finish({ ...said, safety: "problem" });
    expect(openLetter(d)).toMatchObject({ from: "landlord", day });
    expect(safetyOf(d).answers).toEqual({ housing: "problem", paths: "problem" });
    expect(profileOf(d)).toMatchObject({ why: "", values: [] });
    expect(profileOf(d).roadmap[0]).toBe("safe");
    expect([d.rooms, d.sorts]).toEqual([{}, {}]);
    // Finishing twice doesn't make two of them.
    const twice = finishOnramp(d, { ...said, safety: "problem" }, NOW + 1);
    expect(safetyOf(applyChanges(d, twice)).letters).toHaveLength(1);
    // "Yes" and no day yet isn't an answer. Skipped, there is still a letter.
    const open = { ...draft, letter: { from: "landlord", has: "yes", day: null } } as const;
    expect(canContinue(open)).toBe(false);
    const skipped = finish(onrampSkip(onrampSkip(open)));
    expect([openLetter(skipped), safetyOf(skipped).answers]).toEqual([
      null,
      { housing: "problem" },
    ]);
    // Another answer after all: the letter doesn't count, and the rest is there again.
    const other = onrampNext({ ...draft, step: "hope", hasLetter: false });
    expect(other.step).toBe("tryThing");
    expect(openLetter(finish(other))).toBeNull();
  });

  test("every question but the first can be skipped", () => {
    let draft = newOnramp();
    expect(canContinue(draft)).toBe(false);
    expect(onrampSkip(draft)).toBe(draft);
    draft = onrampNext({ ...draft, audience: "me" });
    const seen = [draft.step];
    while (!isLastOnrampStep(draft)) {
      // Where there is nothing to skip, the main button always works.
      expect(canSkip(draft.step) || canContinue(draft)).toBe(true);
      draft = canSkip(draft.step) ? onrampSkip(draft) : onrampNext(draft);
      seen.push(draft.step);
    }
    expect(seen).toEqual(["about", "hope", "tryThing", "room", "safety"]);
    const d = applyChanges(emptyData(), finishOnramp(emptyData(), draft, NOW));
    expect(profileOf(d).roadmap).toEqual([...HABITS]);
    expect(d.sorts).toEqual({});
    expect(d.safety).toEqual({});
  });

  test("progress never goes back and its total never grows", () => {
    const guess = { thing: "", decision: null, end: null, startedAt: NOW, endedAt: null };
    let draft = me();
    const seen = [onrampProgress(draft)];
    while (!isLastOnrampStep(draft)) {
      if (draft.step === "tryThing") draft = { ...draft, firstTry: { ...guess, predicted: 4 } };
      if (draft.step === "tryDecide")
        draft = { ...draft, firstTry: { ...draft.firstTry!, decision: "keep", end: 4 } };
      seen.push(onrampProgress((draft = onrampNext(draft))));
    }
    expect(seen.map((p) => p.at)).toEqual([1, 1, 2, 3, 4, 5, 6, 7]);
    expect(new Set(seen.map((p) => p.of))).toEqual(new Set([7]));
  });

  test("the small try grows step by step, and can be left or walked back", () => {
    const guess = { thing: "", decision: null, end: null, startedAt: NOW, endedAt: null };
    let draft = me({ step: "tryThing" });
    expect(canContinue(draft)).toBe(false);
    draft = { ...draft, firstTry: { ...guess, predicted: 6 } };
    draft = onrampNext(draft);
    expect(draft.step).toBe("tryDecide");
    expect(onrampSkip(draft).step).toBe("room");
    // How it feels now may be left out. Then there is nothing to show next to the guess.
    draft = { ...draft, firstTry: { ...draft.firstTry!, decision: "keep" } };
    expect(onrampNext(draft).step).toBe("room");
    draft = onrampNext({ ...draft, firstTry: { ...draft.firstTry!, end: 2 } });
    expect(draft.step).toBe("tryResult");
    expect(firstTryResult(draft)).toBe("easier");
    expect(onrampBack(draft).step).toBe("tryDecide");
  });

  test("what they skip doesn't count, and is still there when they go back to it", () => {
    const room = { kind: "other", name: "Sewing room", purpose: "" } as const;
    const firstTry: FirstTry = {
      thing: "",
      predicted: 6,
      decision: "keep",
      end: 2,
      startedAt: NOW,
      endedAt: NOW,
    };
    let draft = me({ step: "hope", why: "Rest", room, firstTry });
    draft = onrampSkip(draft);
    draft = onrampSkip(draft);
    expect(draft.step).toBe("room");
    draft = onrampSkip(draft);
    const saved = applyChanges(emptyData(), finishOnramp(emptyData(), onrampSkip(draft), NOW));
    expect(profileOf(saved)).toMatchObject({ why: "", values: [], firstRoomId: null });
    expect([saved.rooms, saved.sorts, saved.safety]).toEqual([{}, {}, {}]);
    draft = onrampBack(draft);
    expect(draft).toMatchObject({ step: "room", room });
    // The small try is one thing: back goes to its first page, with the guess still there.
    draft = onrampBack(draft);
    expect(draft).toMatchObject({ step: "tryThing", firstTry });
    // Going on with it takes the skip back.
    draft = onrampNext(onrampNext(onrampNext(draft)));
    expect(draft.step).toBe("room");
    const all = applyChanges(emptyData(), finishOnramp(emptyData(), onrampNext(draft), NOW));
    expect(Object.values(all.rooms)).toMatchObject([{ name: "Sewing room" }]);
    expect(Object.values(all.sorts)).toMatchObject([{ firstTry: true }]);
    expect(profileOf(all).why).toBe("");
  });

  test("everything they said is saved, and finishing twice makes nothing twice", () => {
    const draft = me({
      step: "safety",
      values: ["Cook a real meal"],
      room: { kind: "kitchen", name: "Kitchen", purpose: " Cook at the stove " },
      safety: "problem",
      firstTry: {
        thing: "Receipt",
        predicted: 6,
        decision: "letGo",
        end: 2,
        startedAt: NOW - 90_000,
        endedAt: NOW,
      },
    });
    const once = applyChanges(emptyData(), finishOnramp(emptyData(), draft, NOW));
    const twice = applyChanges(once, finishOnramp(once, draft, NOW + 5000));
    for (const d of [once, twice]) {
      expect(profileOf(d)).toMatchObject({
        why: "Cook a real meal",
        onrampDoneAt: NOW,
        acknowledgedAt: NOW,
        answers: {},
      });
      expect(safetyOf(d).answers).toEqual({ paths: "problem" });
      expect(roadmapOf(d)[0]).toEqual({ habit: "safe", reason: "safetyAnswer" });
      expect(Object.values(d.rooms)).toEqual([
        expect.objectContaining({ id: profileOf(d).firstRoomId, purpose: "Cook at the stove" }),
      ]);
      expect(Object.values(d.sorts)).toEqual([
        expect.objectContaining({ firstTry: true, predicted: 6, end: 2, actualSeconds: 90 }),
      ]);
    }
  });

  test("picking another room later makes a new one and leaves the first with its steps", () => {
    const pick = (kind: "kitchen" | "bedroom") =>
      me({ room: { kind, name: kind, purpose: "" }, step: "safety" });
    let d = applyChanges(emptyData(), finishOnramp(emptyData(), pick("kitchen"), NOW));
    const [kitchen] = Object.values(d.rooms);
    const steps = [{ id: "s", text: "Clear the stove", safety: true, doneAt: null }];
    d = applyChanges(d, [put("rooms", { ...kitchen!, steps })]);
    d = applyChanges(d, finishOnramp(d, pick("bedroom"), NOW + 9000));
    expect(d.rooms[kitchen!.id]).toMatchObject({ kind: "kitchen", steps });
    expect(d.rooms[profileOf(d).firstRoomId!]).toMatchObject({ kind: "bedroom", steps: [] });
  });

  test("someone who came as a supporter and switched has their first day when they finish", () => {
    let d = applyChanges(
      emptyData(),
      finishOnramp(emptyData(), { ...newOnramp(), audience: "supporter" }, NOW),
    );
    d = applyChanges(d, [patchMain(d, "profile", { audience: "me" }, NOW)]);
    const later = NOW + 40 * 86_400_000;
    d = applyChanges(d, finishOnramp(d, me(), later));
    expect(profileOf(d)).toMatchObject({ onrampDoneAt: later, acknowledgedAt: NOW });
    expect(profileOf(d).roadmap).toHaveLength(5);
  });

  test("stopping for now counts what they said, and they can come back to the rest", () => {
    const draft = me({ step: "room", values: ["Eat at the table"] });
    let d = applyChanges(emptyData(), stopOnramp(emptyData(), draft, NOW));
    expect(profileOf(d)).toMatchObject({ onrampDoneAt: NOW, why: "Eat at the table" });
    expect(openOnramp(d)).toEqual(draft);
    // The next day they finish it. The first day stays the first day.
    const next = { ...openOnramp(d), safety: "problem" as const };
    d = applyChanges(d, finishOnramp(d, next, NOW + 86_400_000));
    expect(profileOf(d)).toMatchObject({ onrampDoneAt: NOW, why: "Eat at the table" });
    expect(profileOf(d).roadmap[0]).toBe("safe");
    expect(onrampStarted(d)).toBe(false);
  });

  test("something can't wait: from the very first screen, with nothing said", () => {
    const d = applyChanges(emptyData(), stopOnramp(emptyData(), newOnramp(), NOW));
    expect(profileOf(d)).toMatchObject({ audience: "me", onrampDoneAt: NOW, acknowledgedAt: null });
    expect(profileOf(d).roadmap).toEqual([...HABITS]);
    expect(openOnramp(d).step).toBe("who");
  });

  test("closing half-way keeps the draft, and finishing clears it", () => {
    const draft = me({ step: "room", values: ["Eat at the table"] });
    const kept = applyChanges(emptyData(), keepOnramp(emptyData(), draft, NOW));
    expect(openOnramp(kept)).toEqual(draft);
    expect([onrampStarted(emptyData()), onrampStarted(kept)]).toEqual([false, true]);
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

  test("a habit they had settled comes back into focus if they say yes", () => {
    let d = cameIn(start(["pause", "sort", "place", "safe", "reflect"]), dates(4));
    d = applyChanges(d, [patchMain(d, "profile", { settled: ["pause"] }, NOW)]);
    const s = suggestRoadmapChange(d, TODAY)!;
    expect(s.habit).toBe("pause");
    d = applyChanges(d, answerRoadmapSuggestion(d, s, true, NOW));
    expect(profileOf(d)).toMatchObject({ settled: [] });
  });

  test("sorting is suggested while the last ones felt hard, not after it has eased", () => {
    const sorts = (...peaks: number[]) =>
      applyChanges(
        start(["pause", "sort", "place", "safe", "reflect"]),
        peaks.map((peak, i) =>
          put("sorts", {
            id: `s${i}`,
            createdAt: i,
            updatedAt: i,
            journalDate: TODAY,
            peak,
          } as SortSession),
        ),
      );
    expect(suggestRoadmapChange(sorts(3, 8, 7), TODAY)?.reason).toBe("hardToDecide");
    expect(suggestRoadmapChange(sorts(8, 9, 4), TODAY)).toBeNull();
    expect(suggestRoadmapChange(sorts(9), TODAY)).toBeNull();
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
