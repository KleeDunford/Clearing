/**
 * For tests only: lives through months as an invented person who does anything the rules allow, in
 * any order, with a clock that is now and then set wrong. After every step `check` looks at what
 * must always be true (BRIEF section 4). The same seed always gives the same life, so a failure can
 * be run again.
 */
import { exportData, importChanges, parseBackup, readRecord } from "../backup";
import {
  CHECK_IN_QUESTIONS,
  checkInAlso,
  checkInChanges,
  checkInSays,
  checkInTrend,
  checkInWorry,
  saveCheckIn,
} from "../check-in";
import { currentLesson, finishDay, noteLessonShown, saveCard } from "../course";
import type { Lesson } from "../course";
import {
  applyChanges,
  COLLECTIONS,
  draftOf,
  dropDraft,
  emptyData,
  GLADE_SPOTS,
  gladeOf,
  keepDraft,
  list,
  makeId,
  patchMain,
  profileOf,
  safetyOf,
  SCHEMA_VERSION,
  settingsOf,
} from "../data";
import {
  FLOWERS,
  feedBirds,
  gladeView,
  journalDays,
  markVisitSeen,
  openOffer,
  openPart,
  PARTS,
  passOnThing,
  plantFlowers,
  respondToOffer,
  rewardReflection,
  rewardPractice,
  rewardSummary,
  setOutMeal,
  seedBalance,
  storiesSoFar,
  TIN,
  VISITOR_NAMES,
  visitorsHere,
} from "../glade";
import {
  feelingsAround,
  findings,
  guessVsReal,
  headline,
  noteWorthKnowing,
  rememberPatterns,
  roomsOverTime,
  whatHelped,
  whatPulls,
  whenItComesIn,
  worthKnowing,
} from "../insights";
import {
  closedMaybeBoxes,
  createMaybeBox,
  deleteMaybeBox,
  dueMaybeBoxes,
  maybeNotToday,
  openMaybeBoxes,
  revisitMaybeBox,
  undoMaybeNotToday,
} from "../maybe";
import { applyLess, declineLess, needItLess } from "../needless";
import {
  dropMakeRoom,
  markRuleOffered,
  nameWaiting,
  newPauseDraft,
  pauseBack,
  pauseChoices,
  pauseInFull,
  pauseNext,
  pauseProgress,
  pauseStep,
  pauseTalk,
  pauseToChoice,
  planToMakeRoom,
  resolveWaiting,
  roomsToPick,
  ruleToOffer,
  savePause,
  waitingAt,
  waitingList,
  waitLonger,
  whatsWaiting,
} from "../pause";
import type { PauseDraft } from "../pause";
import { draw } from "../random";
import {
  canReflectOn,
  changeWords,
  closeLookBacks,
  closingFor,
  dayBefore,
  daysToRead,
  deleteReflection,
  dontShowAgain,
  hasChanged,
  keepUnfinished,
  keptThoughts,
  leftDays,
  mayHaveArrived,
  mayHaveLeft,
  notesOn,
  openDays,
  openLookBack,
  openPage,
  pastThought,
  pileOf,
  reflectSteps,
  saveReflection,
  sentencesOf,
  showAgain,
  sortFelt,
  takeOutLines,
  thoughtKey,
  undoChanges,
  unfinishedDay,
} from "../reflect";
import type { OwnLine } from "../reflect";
import {
  addMemory,
  addOwnWords,
  BELIEFS,
  boxOfThing,
  deleteMemory,
  deleteOwnWords,
  listMemories,
  markHelped,
  ownEvidence,
  ownReframes,
  ownRules,
  rankReframes,
  reframesThatHelped,
  saveOneThing,
} from "../reframes";
import {
  answerComesIn,
  answerLaterSafety,
  answerRoadmapSuggestion,
  answerSticking,
  canContinue,
  canSkip,
  changeHope,
  closeLater,
  finishOnramp,
  HABITS,
  isLastOnrampStep,
  keepOnramp,
  laterQuestions,
  LATER_SAFETY,
  moveHabit,
  onrampBack,
  onrampNext,
  onrampProgress,
  onrampSkip,
  openOnramp,
  reorderRoadmap,
  roadmapOf,
  settleHabit,
  STICKING_POINTS,
  stopOnramp,
  suggestRoadmapChange,
} from "../roadmap";
import type { OnrampDraft } from "../roadmap";
import {
  activeRooms,
  addRoom,
  addStep,
  archivedRooms,
  archiveRoom,
  editRoom,
  notesIn,
  putStepBack,
  rateRoom,
  removeStep,
  reorderRooms,
  ROOM_KINDS,
  ROOM_USES,
  roomToRate,
  stepsInOrder,
  toggleStep,
} from "../rooms";
import {
  answerSafety,
  doSafetyStep,
  notFixedYet,
  SAFETY_ITEMS,
  doLetterStep,
  letterStepNow,
  letterToAskAbout,
  openLetter,
  removeLetter,
  safetyForToday,
  safetyNotes,
  safetyNotQuite,
  safetyNotToday,
  safetySteps,
  saveLetter,
  sayHowItWent,
  settleLetter,
  undoLetterStep,
  undoSafetyNotToday,
  supportNeeded,
  undoSafetyStep,
} from "../safety";
import { shareIdeas } from "../share";
import {
  answerLeaving,
  backByDay,
  goingOutToday,
  leaveAnotherWay,
  leavePlaceAlone,
  leavingToAsk,
  leftOnDay,
  markPlace,
  moveLeaving,
  newSortDraft,
  putDownSort,
  SORT_LADDER,
  sortBack,
  sortNext,
  sortOpen,
  sortResume,
  sortSkip,
  sortStep,
  sortStop,
  sayLastDay,
  saveSort,
  startedPlaces,
  stillLeaving,
  undoLeaving,
  suggestSession,
} from "../sort";
import type { SortDraft } from "../sort";
import { addDays, DAY_MS, HOUR_MS, journalDateFor, MINUTE_MS } from "../time";
import {
  answerOffer,
  noteShown,
  notHereYet,
  putAway,
  rateOnToday,
  roomToAskAbout,
  sayWhereItIs,
  todayPlan,
  undoPutAway,
  unrateOnToday,
  unsayWhereItIs,
  withAskedOn,
} from "../today";
import type {
  Change,
  Data,
  DateKey,
  Feeling,
  Ms,
  Place,
  Rating10,
  RoomUse,
  Route,
  SortPile,
  WayOut,
} from "../types";

const FEELINGS: Feeling[] = ["calm", "tired", "lonely", "sad", "angry", "ashamed", "proud"];
const PLACES: Place[] = [
  "shop",
  "online",
  "post",
  "thrift",
  "curbside",
  "freeTable",
  "person",
  "home",
];
const ROUTES: Route[] = ["bought", "free", "gift", "found"];
const WAYS: WayOut[] = ["donate", "giveTo", "putOut", "recycle", "bin", "sell", "return"];
/** Things people type: empty, spaces, an accent, an emoji, half an emoji, markup, a word that is a
 * property of every object, and a long one. */
const TEXTS = [
  "",
  "  ",
  "Mom's lamp",
  "Café cups",
  "\u{1F9E6} socks",
  "\ud83e",
  '<b>"notes"</b>\n\\',
  "constructor",
  "2027-01-05",
  "so much ".repeat(200),
];

const block = (id: string, savesTo: string, options?: string[]) => ({
  type: options ? "pick" : "write",
  id,
  savesTo,
  options: options?.map((value) => ({ value, label: `I want ${value}` })),
});
const KINDS = ["kitchen", "garage", "bathroom", "unsure"];
const PATHS = ["clear", "tight", "blocked", "private"];
/** A course in the shape of the real one, with every kind of answer that is copied elsewhere. */
export const DAYS: Lesson[] = Array.from({ length: 10 }, (_, i) => ({
  id: `me-${i + 1}`,
  audience: "me",
  number: i + 1,
  habit: [null, null, null, "pause", "sort", "sort", "place", "safe", null, null][i] as null,
  cards: [
    { id: "a", blocks: i === 1 ? [block("why", "profile.why")] : [] },
    { id: "b", blocks: i === 1 ? [block("wish", "profile.values", ["cook", "host"])] : [] },
    { id: "c", blocks: i === 2 ? [block("mine", "beliefs", [...BELIEFS])] : [] },
    { id: "d", blocks: i === 9 ? [block("rule", "ownWords.rule")] : [] },
    { id: "e", blocks: i === 3 ? [block("ways", "profile.acquires", ROUTES)] : [] },
    { id: "f", blocks: i === 1 ? [block("room", "profile.firstRoom", KINDS)] : [] },
    { id: "g", blocks: i === 1 ? [block("purpose", "room.purpose")] : [] },
    { id: "h", blocks: i === 7 ? [block("path", "safety.paths", PATHS)] : [] },
  ],
}));

const CARDS = ["memory-1", "waste-1", "space-1"].map((id, i) => ({
  id,
  title: id,
  body: "",
  keep: "",
  beliefs: [BELIEFS[i]!],
  style: null,
  moment: "any" as const,
  routes: null,
}));

/** Stops at the first change to something that is already saved: rules return changes, always. */
function freeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

export interface Life {
  data: Data;
  now: Ms;
  /** What was done, for the message when something is wrong. */
  did: string[];
  /** See `check`. */
  joined?: boolean;
}

const START: Ms = new Date(2026, 9, 20, 19).getTime();

export function newLife(): Life {
  return { data: emptyData(), now: START, did: [] };
}

/** One person, from `from` on. `steps` things happen, a few hours apart, sometimes weeks. */
export function live(seed: number, steps: number, from: Life = newLife()): Life {
  let { data, now } = from;
  const { joined = false } = from;
  const did = [...from.did];
  let n = 0;
  const roll = () => draw("life", seed, n++);
  const chance = (p: number) => roll() < p;
  const one = <T>(items: readonly T[]): T => items[Math.floor(roll() * items.length)]!;
  const some = <T>(items: readonly T[]): T[] => items.filter(() => chance(0.3));
  const upTo = (most: number) => Math.floor(roll() * (most + 1));
  const rating = () => upTo(10) as Rating10;
  const text = () => one(TEXTS);
  const id = () => makeId(now, `${seed}:${n++}`);
  const anyOf = <T extends object>(records: Record<string, T>): T | undefined =>
    one(Object.values(records));

  const commit = (changes: Change[]) => {
    const before = data;
    data = applyChanges(data, freeze(changes));
    checkRewards(before, data);
    // It says whether two records with one id are the same one: see `pick` in backup.
    for (const { collection, id, value } of changes) {
      const old = before[collection][id];
      must(!old || !value || old.createdAt === value.createdAt, `${collection}/${id} is as old`);
    }
    return changes;
  };
  /** Doing the same thing twice in a row is what a shaky hand does. It must pay once. */
  const twice = (rule: () => Change[]) => {
    commit(rule());
    if (chance(0.3)) {
      const before = data;
      commit(rule());
      checkSame(before, data);
    }
  };
  const pass = () => void (now += upTo(20) * MINUTE_MS);

  /* ------------------------------------------------------- what a person can do */

  const welcome = () => {
    let d: OnrampDraft = openOnramp(data);
    for (let i = 0; i < 40; i++) {
      pass();
      if (d.step === "who") d = { ...d, audience: chance(0.95) ? "me" : "supporter" };
      if (d.step === "hope") d = { ...d, values: some(["Cook", "Rest", "Host"]), why: text() };
      if (d.step === "room")
        d = { ...d, room: chance(0.7) ? { kind: one(ROOM_KINDS), name: "A", purpose: "" } : null };
      if (d.step === "safety") d = { ...d, safety: one(["ok", "problem", "unsure"]) };
      if (d.step === "tryThing")
        d = {
          ...d,
          firstTry: {
            thing: "One small thing",
            predicted: rating(),
            decision: null,
            end: null,
            startedAt: now,
            endedAt: null,
          },
        };
      const t = d.firstTry;
      if (d.step === "tryDecide" && t)
        d = {
          ...d,
          firstTry: {
            ...t,
            decision: one(["keep", "letGo", "maybe"]),
            end: rating(),
            endedAt: now,
          },
        };
      const { at, of } = onrampProgress(d);
      must(at >= 1 && at <= of, "the welcome never counts past its end");
      if (isLastOnrampStep(d)) {
        const done = d;
        return twice(() => finishOnramp(data, done, now));
      }
      if (chance(0.1)) d = onrampBack(d);
      else if (canSkip(d.step) && chance(0.2)) d = onrampSkip(d);
      else if (canContinue(d) || d.step === "who") d = onrampNext(d);
      else d = onrampSkip(d);
      if (chance(0.5)) commit(keepOnramp(data, d, now));
      // Closed half-way and opened again another day, or stopped for now.
      if (chance(0.03)) return;
      const half = d;
      if (chance(0.03)) return twice(() => stopOnramp(data, half, now));
    }
  };

  const lookBack = () => {
    const today = journalDateFor(now);
    const date = chance(0.2) ? addDays(today, -1) : today;
    const { base, draft } = openLookBack(data, date, now);
    let d = draft;
    if (chance(0.3))
      d = {
        ...d,
        cameIn: [...d.cameIn, { id: id(), what: text(), route: one(ROUTES), pauseId: null }],
      };
    if (chance(0.3))
      d = {
        ...d,
        wentOut: [
          ...d.wentOut,
          { id: id(), what: text(), way: one([...WAYS, "others" as const]), sortId: null },
        ],
      };
    if (chance(0.2)) d = { ...d, cameIn: d.cameIn.slice(1), wentOut: d.wentOut.slice(1) };
    if (chance(0.5))
      d = {
        ...d,
        feelings: some(FEELINGS),
        beliefs: some(BELIEFS),
        reframe: text(),
        keepThought: chance(0.5),
        learned: text(),
        urgesRidden: upTo(3),
        dayRating: one([1, 2, 3, 4, 5, null] as const),
      };
    const [left, came] = [mayHaveLeft(data, d), mayHaveArrived(data, d)];
    if (chance(0.4)) d = { ...d, wentOut: [...d.wentOut, ...some(left)] };
    if (chance(0.4)) d = { ...d, arrived: [...(d.arrived ?? []), ...came] };
    [...left, ...d.wentOut].forEach((w) => pileOf(data, w));
    const past = pastThought(data, date);
    if (past && chance(0.5)) d = { ...d, thoughtShown: thoughtKey(past) };
    [sortFelt(data, d), past, closingFor(d), keptThoughts(data), notesOn(data, d)].forEach(freeze);
    const steps = reflectSteps(d, { short: chance(0.2) });
    const seen = steps.slice(0, 1 + upTo(steps.length - 1));
    // One that was saved before is never left unfinished.
    if (!data.reflections[date] && chance(0.2)) {
      const half = { draft: d, base, seen, step: seen.at(-1)! };
      return twice(() => keepUnfinished(data, date, half, now));
    }
    const before = data;
    const save = () => [
      ...saveReflection(data, d, now, { base, seen }),
      ...keepUnfinished(data, date, null, now),
    ];
    twice(save);
    must(!!data.reflections[date], "a look-back that was written is there");
    const summary = rewardSummary(before, data);
    if (!before.ledger[`jg:${date}`]) {
      must(summary.springFilled || summary.visitors.length > 0, "a new day's look-back counts");
      must(
        seedBalance(data) > seedBalance(before) || seedBalance(before) >= TIN,
        "and pays, if it fits",
      );
      const { flowers, birds } = gladeView(before, journalDateFor(now));
      must(
        summary.evenings === null ||
          !!(summary.parts[0] ?? summary.flowers[0] ?? summary.birds) ||
          (flowers.length === FLOWERS.length && birds !== null),
        "a gift came, unless everything is out there already",
      );
      must(
        summary.flowers.every((kind) => !flowers.some((f) => f.kind === kind)),
        "flowers that are announced weren't there before",
      );
    }
    if (before.reflections[date] && chance(0.2)) {
      twice(() => undoChanges(data, date, before, now));
      must(!hasChanged(before, data, date), "a change that is undone left nothing behind");
    }
    if (chance(0.05)) twice(() => deleteReflection(data, date, now));
    const written = list(data, "reflections");
    if (written.length && chance(0.1)) {
      const { id: any, cameIn, wentOut } = one(written);
      const before = dayBefore(data, any)!;
      const lines: OwnLine[] = [
        ...sentencesOf(before.day.learned).map((_, at) => ({ in: "learned", at }) as const),
        ...cameIn.map((c) => ({ in: "cameIn", id: c.id }) as const),
        ...wentOut.map((w) => ({ in: "wentOut", id: w.id }) as const),
        ...([{ in: "feelings" }, { in: "leftThere" }, { in: "reframe", at: 0 }] as const),
      ];
      const out = some(lines);
      twice(() => takeOutLines(data, before, out, now));
      twice(() => takeOutLines(data, before, out.slice(1), now));
      twice(() => changeWords(data, any, { learned: text(), keepThought: chance(0.5) }, now));
      openPage(data);
    }
    if (past && chance(0.1)) {
      twice(() => dontShowAgain(data, past, now));
      if (chance(0.3)) twice(() => showAgain(data, past, now));
    }
  };
  /** The app does this at every start: whatever was left on a day that has closed is saved. */
  const closeDays = () => {
    const left = Object.keys(draftOf<object>(data, "lookBack") ?? {})
      .filter((date) => date < addDays(journalDateFor(now), -1))
      .map((date) => ({ date, half: unfinishedDay(data, date)! }));
    twice(() => closeLookBacks(data, now));
    for (const { date, half } of left) {
      const { learned = "", cameIn = [] } = data.reflections[date] ?? {};
      must(learned.includes(half.draft.learned.trim()), `what was written on ${date} is kept`);
      const there = cameIn.map((t) => t.id);
      must(
        half.draft.cameIn.every((t) => there.includes(t.id)),
        `what came in on ${date} is kept`,
      );
      must(!unfinishedDay(data, date), `${date} is saved once`);
      must(!!data.ledger[`jg:${date}`], `${date} pays like any other`);
    }
  };

  const answer = (d: PauseDraft): PauseDraft => {
    const step = pauseStep(d);
    switch (step) {
      case "item":
        return {
          ...d,
          item: text(),
          photoId: chance(0.2) ? id() : null,
          place: chance(0.8) ? one(PLACES) : null,
          route: chance(0.3) ? one(ROUTES) : null,
          price: chance(0.3) ? upTo(500) / 4 : null,
        };
      case "spot":
        return chance(0.5)
          ? { ...d, homeSpot: text() }
          : { ...d, answers: { ...d.answers, whereLive: "no" } };
      case "whichRoom":
        return { ...d, roomId: one([null, ...roomsToPick(data).map((r) => r.id)]) };
      case "whereLive":
      case "alreadyHave":
      case "useSoon":
      case "canPay":
      case "getLater":
      case "helpsGoal":
        return chance(0.8)
          ? {
              ...d,
              answers: { ...d.answers, [step]: one(["yes", "no", "unsure"] as const) },
            }
          : d;
      case "urge":
        return {
          ...d,
          urgeBefore: chance(0.8) ? rating() : null,
          beliefs: some(BELIEFS),
          feeling: chance(0.5) ? one(FEELINGS) : null,
        };
      case "reframes":
        return {
          ...d,
          reframesSeen: rankReframes(CARDS, data, { moment: "pause" }).map((c) => c.id),
          reframeHelped: chance(0.4) ? "memory-1" : null,
        };
      case "urgeAgain":
        return { ...d, urgeAfter: rating(), messageToSelf: text() };
      default:
        return d;
    }
  };
  const pause = () => {
    const kept = draftOf<PauseDraft>(data, "pause");
    let d =
      kept ?? newPauseDraft(now, `${seed}:${n++}`, { length: one(["quick", "full", "trip"]) });
    for (let i = 0; i < 40; i++) {
      if (pauseStep(d) === "choice") {
        if (d.talk || !chance(0.3)) break;
        d = chance(0.5) ? pauseInFull(data, d) : pauseTalk(d);
      }
      pass();
      d = answer(d);
      const { at, of } = pauseProgress(d) ?? { at: 1, of: 1 };
      must(at <= of, "no step is past the last one");
      if (chance(0.1)) d = pauseBack(d);
      else if (chance(0.05)) d = pauseToChoice(d);
      else if (chance(0.05)) d = pauseInFull(data, d);
      else d = pauseNext(d);
      if (chance(0.3)) commit(keepDraft(data, "pause", d, now));
      if (chance(0.03)) return;
    }
    const outcome = one(pauseChoices(d));
    // They can wander for longer than that. "I've decided" is on every page.
    d = pauseToChoice(d);
    d = { ...d, outcome, ...one(waitingAt(data, d.place, now).days) };
    const other = pauseChoices(d).find((o) => o !== outcome)!;
    must(
      same(
        rewardsIn(savePause(data, d, now)),
        rewardsIn(savePause(data, { ...d, outcome: other }, now)),
      ),
      "what was decided makes no difference to the reward",
    );
    const count = practiceCount(data);
    twice(() => [...savePause(data, d, now), ...dropDraft(data, "pause")]);
    must(practiceCount(data) <= count + 1, "one Pause is one record");
    // Back from the last screen, a different answer.
    if (chance(0.1)) twice(() => savePause(data, { ...d, outcome: other, item: text() }, now));
    const what = text();
    if (chance(0.3)) twice(() => planToMakeRoom(data, d.id, what, now));
    if (chance(0.05)) twice(() => dropMakeRoom(data, d.id, now));
    const rule = ruleToOffer(data, d.id);
    if (rule) twice(() => markRuleOffered(data, rule, now));
    must(!ruleToOffer(data, d.id) || !rule, "a rule is offered once");
  };
  const decideWaiting = () => {
    const thing = one(waitingList(data, now))?.pause;
    if (!thing) return;
    const { place, waitUntil, waitFrom = null } = thing;
    if (chance(0.2)) {
      const name = { item: text(), place: one(PLACES) };
      twice(() => nameWaiting(data, thing.id, name, now));
    }
    if (chance(0.3)) {
      const later = one(waitingAt(data, place, now).days);
      return twice(() => waitLonger(data, thing.id, later, now));
    }
    const result = one(["left", "took"] as const);
    twice(() => resolveWaiting(data, thing.id, result, now));
    // "Undo" puts the question back.
    const asBefore = { waitUntil: waitUntil ?? today(), waitFrom };
    if (chance(0.2)) twice(() => waitLonger(data, thing.id, asBefore, now));
  };

  const today = () => journalDateFor(now);
  const sort = () => {
    const kept = draftOf<SortDraft>(data, "sort");
    let d = kept
      ? sortResume(kept, now)
      : newSortDraft(data, now, `${seed}:${n++}`, {
          area: text(),
          roomId: chance(0.4) ? (anyOf(data.rooms)?.id ?? null) : null,
          ...(chance(0.3) ? { category: one(SORT_LADDER) } : null),
        });
    for (let i = 0; i < 20 && sortStep(d) !== "done"; i++) {
      now += upTo(30) * MINUTE_MS;
      const step = sortStep(d);
      if (step === "guess") d = { ...d, predicted: chance(0.9) ? rating() : null };
      if (step === "after")
        d = {
          ...d,
          peak: chance(0.8) ? rating() : null,
          end: chance(0.8) ? rating() : null,
        };
      if (step === "piles")
        d = { ...d, piles: some<SortPile>(["keep", "letGo", "letGo", "maybe"]) };
      if (step === "notes") d = { ...d, hardest: text(), easier: text(), beliefs: some(BELIEFS) };
      if (step === "plan" && d.plan)
        d = {
          ...d,
          plan: { way: one(WAYS), when: addDays(today(), upTo(7)) },
          what: text(),
          others: chance(0.3)
            ? [
                {
                  what: text(),
                  ...backByDay({ way: one(WAYS), when: today() }, addDays(today(), 3)),
                },
              ]
            : [],
        };
      if (step === "maybe" && d.maybe && chance(0.5))
        d = {
          ...d,
          maybe: { ...d.maybe, label: text(), revisitOn: addDays(today(), 1 + upTo(9)) },
        };
      if (step === "after" && chance(0.2)) d = sortOpen(d, "notes", now);
      else if (step === "sorting" && chance(0.2)) d = sortStop(d, now);
      else if (step !== "guess" && chance(0.1)) d = sortBack(d, now);
      else if (step !== "guess" && chance(0.1)) d = sortSkip(d, now);
      else d = sortNext(d, now);
      if (chance(0.4)) commit(keepDraft(data, "sort", d, now));
      if (chance(0.03)) return;
    }
    if (sortStep(d) !== "done") return;
    const count = practiceCount(data);
    twice(() => [...saveSort(data, d, now), ...dropDraft(data, "sort")]);
    if (chance(0.3)) {
      const opened = sortOpen(d, chance(0.5) ? "piles" : "notes", now);
      must(sortStep(sortBack(opened, now)) === "done", "back from what was opened is the end");
      d = { ...sortBack(opened, now), hardest: text() };
      twice(() => saveSort(data, d, now));
    }
    const began = d.predicted !== null || d.trail.includes("sorting");
    must(practiceCount(data) === count + (began ? 1 : 0), "one session, one record");
    if (chance(0.1)) {
      // Back from the last screen, with another idea about the piles.
      const changed = { ...d, piles: some<SortPile>(["letGo", "maybe"]) };
      twice(() => saveSort(data, changed, now));
    }
  };
  const spotFinished = () => {
    const [place] = startedPlaces(data);
    if (!place) return;
    if (!place.sortId) return void commit(putDownSort(data));
    const id = place.sortId;
    twice(() => markPlace(data, id, false, now));
    if (chance(0.3)) twice(() => markPlace(data, id, true, now));
    twice(() => leavePlaceAlone(data, id, chance(0.7), now));
  };
  const pileLeft = () => {
    const pile = one(stillLeaving(data));
    const said = one(["left", "tomorrow", "kept"] as const);
    if (!pile) return;
    twice(() => answerLeaving(data, pile, said, now));
    must(!leavingToAsk(data, now).some((l) => l.id === pile.id), "an answer ends the question");
    if (chance(0.3)) twice(() => undoLeaving(data, pile, pile.plan, now));
    const other = one(stillLeaving(data));
    if (other && chance(0.3)) twice(() => moveLeaving(data, other, addDays(today(), upTo(9)), now));
    else if (other && chance(0.3)) twice(() => leftOnDay(data, other, addDays(today(), -1), now));
    else if (other && chance(0.3)) {
      twice(() => leaveAnotherWay(data, other, { way: one(WAYS) }, now));
      twice(() => sayLastDay(data, other, addDays(today(), upTo(4)), now));
    }
    const asked = new Set(leavingToAsk(data, now).map((l) => l.id));
    must(
      !goingOutToday(data, now).some((l) => asked.has(l.id)),
      "it goes out, or it is asked about",
    );
  };

  const maybe = () => {
    const luck = roll();
    const box = anyOf(data.maybeBoxes);
    if (luck < 0.3 || !box) {
      const input = { id: id(), label: text(), revisitOn: addDays(today(), 1 + upTo(40)) };
      return twice(() => createMaybeBox(data, input, now));
    }
    if (luck < 0.4) return twice(() => createMaybeBox(data, { id: box.id, label: text() }, now));
    if (luck < 0.5) return twice(() => deleteMaybeBox(data, box.id));
    const due = one(dueMaybeBoxes(data, today())) ?? box;
    const reply = {
      needed: chance(0.3),
      next: one(["letGo", "keptSome", "waitMore"] as const),
      tookOut: chance(0.3),
      note: text(),
      plan: chance(0.6) ? { way: one(WAYS), when: addDays(today(), upTo(7)) } : null,
    };
    if (chance(0.2)) {
      twice(() => maybeNotToday(data, due.id, now));
      must(!dueMaybeBoxes(data, today()).some((b) => b.id === due.id), "not today is not today");
      if (chance(0.5)) twice(() => undoMaybeNotToday(data, due, now));
    }
    twice(() => revisitMaybeBox(data, due.id, reply, now));
  };

  const rooms = () => {
    const luck = roll();
    const room = one(chance(0.9) ? activeRooms(data) : Object.values(data.rooms));
    if (!room || luck < 0.08) {
      const input = {
        id: id(),
        name: text(),
        kind: one(ROOM_KINDS),
        purpose: text(),
        steps: some([
          { text: "Clear the stove", safety: true },
          { text: "A hook", safety: false },
        ]),
      };
      return commit(addRoom(data, input, now));
    }
    if (luck < 0.15) return twice(() => editRoom(data, room.id, { name: text() }, now));
    if (luck < 0.2) return twice(() => archiveRoom(data, room.id, !room.archived, now));
    if (luck < 0.25) {
      const order = activeRooms(data).map((r) => r.id);
      return twice(() => reorderRooms(data, order.reverse(), now));
    }
    if (luck < 0.4) {
      const step = { id: id(), text: text(), safety: chance(0.3) };
      return twice(() => addStep(data, room.id, step, now));
    }
    const step = one(room.steps);
    if (luck < 0.45 && step) {
      twice(() => removeStep(data, room.id, step.id, now));
      if (chance(0.5)) twice(() => putStepBack(data, room.id, step, now));
      return;
    }
    if (luck < 0.65 && step) return commit(toggleStep(data, room.id, step.id, now));
    const use = (1 + upTo(4)) as RoomUse;
    const note = text();
    twice(() => rateRoom(data, room.id, use, note, now));
  };

  const lesson = () => {
    const shown = currentLesson(data, DAYS, "me", today())?.day;
    if (shown) twice(() => noteLessonShown(data, shown.id, now));
    const next = shown ?? one(DAYS);
    const answers = {
      why: text(),
      wish: some(["cook", "host"]),
      mine: some(BELIEFS),
      rule: text(),
      ways: some(ROUTES),
      room: one(KINDS),
      purpose: text(),
      path: one(PATHS),
    };
    const given = Object.fromEntries(
      next.cards
        .flatMap((c) => c.blocks)
        .filter(() => chance(0.8))
        .map((b) => [b.id!, answers[b.id as keyof typeof answers]]),
    );
    if (chance(0.4)) return twice(() => saveCard(data, next, upTo(9), given, now));
    const before = data.course[next.id]?.completedAt;
    twice(() => finishDay(data, next, given, now));
    if (before) must(data.course[next.id]!.completedAt === before, "a finished day stays finished");
  };

  const notebook = () => {
    const luck = roll();
    const memory = anyOf(data.memories);
    const words = anyOf(data.ownWords);
    const input = { id: id(), item: text(), sentence: text(), photoId: chance(0.4) ? id() : null };
    if (luck < 0.35) return twice(() => addMemory(data, input, now));
    if (luck < 0.45 && memory)
      return twice(() => addMemory(data, { ...input, id: memory.id }, now));
    if (luck < 0.5 && memory) return twice(() => deleteMemory(data, memory.id));
    if (luck < 0.55 && words) return twice(() => deleteOwnWords(data, words.id));
    if (luck < 0.65) return twice(() => markHelped(data, one(CARDS).id, now));
    if (luck < 0.75) {
      const way = one(["donate", "return", null] as const);
      const plan = backByDay({ way, when: addDays(today(), 2) }, addDays(today(), upTo(4)));
      const box = { label: text(), where: text(), revisitOn: addDays(today(), 1 + upTo(40)) };
      const belief = one([...BELIEFS, null]);
      // They go back, now and then, and give another answer about the same thing.
      for (let answers = chance(0.3) ? 2 : 1; answers > 0; answers--) {
        const goes = one(["keep", "letGo", "maybe"] as const);
        twice(() =>
          saveOneThing(data, { id: input.id, what: text(), goes, plan, box, belief }, now),
        );
        must(!!data.maybeBoxes[boxOfThing(input.id)] === (goes === "maybe"), "one thing, one end");
      }
      return;
    }
    const own = { id: input.id, kind: one(["reframe", "rule"] as const), text: text() };
    twice(() => addOwnWords(data, { ...own, belief: one([...BELIEFS, null]) }, now));
  };

  const inTheGlade = () => {
    const here = visitorsHere(data, today());
    if (chance(0.7))
      twice(() =>
        markVisitSeen(
          data,
          here.map((v) => v.id),
          now,
        ),
      );
    for (const visit of here) {
      const offer = openOffer(data, visit);
      if (!offer || chance(0.3)) continue;
      const reply = one(offer.answers);
      twice(() => respondToOffer(data, visit.id, reply, now, "Thank you"));
    }
    const thing = one(gladeOf(data).spots);
    if (thing && here[0] && chance(0.1))
      twice(() => passOnThing(data, thing, here[0]!.visitorId, now, "Thank you"));
    if (chance(0.2)) commit(plantFlowers(data, one(FLOWERS), now));
    if (chance(0.2)) commit(setOutMeal(data, one(VISITOR_NAMES), now));
    if (chance(0.2)) commit(feedBirds(data, now));
    if (chance(0.1)) commit(openPart(data, one(PARTS), now));
  };

  const readPatterns = () => {
    const shown = findings(data, today());
    twice(() => rememberPatterns(data, shown, now));
    must(same(findings(data, today()), shown), "a pattern they have read stays where it was");
  };

  const seePattern = () => {
    const worth = worthKnowing(data, today(), () => []);
    if (!worth) return;
    twice(() => noteWorthKnowing(data, worth, now));
    const keys = worth.map((f) => f.code);
    const next = worthKnowing(data, addDays(today(), 1), () => []) ?? [];
    must(!next.some((f) => keys.includes(f.code)), "Today tells of a pattern once");
  };

  const plans = () => {
    const less = needItLess(data, today());
    if (less) return commit((chance(0.5) ? applyLess : declineLess)(data, less, now));
    const change = suggestRoadmapChange(data, today());
    if (change)
      return commit(
        withAskedOn(data, answerRoadmapSuggestion(data, change, chance(0.5), now), now),
      );
    const room = roomToAskAbout(data, today());
    if (room) return twice(() => withAskedOn(data, rateRoom(data, room.id, 3, "", now), now));
    if (chance(0.3)) {
      const order = moveHabit(profileOf(data).roadmap, one(HABITS), one([-1, 1] as const));
      return twice(() => reorderRoadmap(data, order, now));
    }
    const { reminder } = settingsOf(data);
    const patch = { discreet: chance(0.5), reminder: { ...reminder, on: chance(0.8) } };
    twice(() => [patchMain(data, "settings", patch, now)]);
  };
  /** The short questions of the second and third day, and what else is answered on Today itself. */
  const onToday = () => {
    const which = laterQuestions(data, today());
    if (which) {
      if (which === "habits")
        for (const p of some(STICKING_POINTS))
          twice(() => answerSticking(data, p, one(["often", "sometimes", "rarely"]), now));
      else {
        if (chance(0.5)) twice(() => answerComesIn(data, some(ROUTES), now));
        for (const item of some(LATER_SAFETY))
          twice(() => answerLaterSafety(data, item, one(["ok", "problem", "unsure", "na"]), now));
      }
      if (chance(0.2)) return; // Left half-way.
      twice(() => closeLater(data, which, chance(0.7), now));
      must(laterQuestions(data, today()) === null, "one set of questions a day");
    }
    const { primary, more } = todayPlan(data, now, DAYS, { browser: chance(0.5) });
    twice(() => noteShown(data, [primary, ...more], now));
    for (const a of [primary, ...more]) {
      if (a.kind === "safety" && chance(0.5)) twice(() => safetyNotToday(data, a.item, now));
      if (a.kind === "offer") twice(() => answerOffer(data, a.offer, chance(0.5), now));
      if (a.kind === "offer" && a.offer.kind === "room" && chance(0.5)) {
        const { id: roomId } = a.offer;
        const before = data;
        twice(() => rateOnToday(data, roomId, one(ROOM_USES), now));
        if (chance(0.3)) twice(() => unrateOnToday(data, roomId, before, now));
      }
      if (chance(0.1)) {
        const before = data;
        twice(() => putAway(data, a, now));
        if (chance(0.3)) twice(() => undoPutAway(data, a, before, now));
      }
      if (a.kind === "endedUp") {
        twice(() =>
          chance(0.2)
            ? notHereYet(data, a.pauseId, now)
            : sayWhereItIs(
                data,
                a.pauseId,
                one(["hasPlace", "leftAgain", "sendingBack", "skipped"]),
                now,
              ),
        );
        if (chance(0.3)) twice(() => unsayWhereItIs(data, a.pauseId, now));
      }
    }
    if (chance(0.2)) twice(() => settleHabit(data, one(HABITS), chance(0.7), now));
    if (chance(0.1)) twice(() => changeHope(data, chance(0.5) ? text() : "", now));
  };
  const letter = () => {
    const luck = roll();
    if (letterToAskAbout(data, today()))
      return twice(() => sayHowItWent(data, one(["passed", "back", "else", null]), now));
    const next = letterStepNow(data, today());
    if (next && luck < 0.5) return twice(() => doLetterStep(data, next.step, now));
    if (luck < 0.55)
      return twice(() => undoLetterStep(data, one(["note", "someone", "list"]), now));
    if (luck < 0.6) return twice(() => settleLetter(data, now));
    if (luck < 0.65) return twice(() => removeLetter(data, now));
    const from = one(["landlord", "city", "court", "unsure"] as const);
    const day = chance(0.7) ? addDays(today(), upTo(20)) : null;
    // Saved twice it is the same letter, not a second one.
    twice(() => saveLetter(data, { from, day, about: text() }, now));
  };
  const safety = () => {
    if (chance(0.4)) return letter();
    const item = safetyForToday(data, today())?.item ?? one(SAFETY_ITEMS);
    const step = one(["Clear the stove", "Move the rug"]);
    const luck = roll();
    if (luck < 0.2) return twice(() => doSafetyStep(data, item, step, now));
    if (luck < 0.3) return twice(() => undoSafetyStep(data, item, step, now));
    if (luck < 0.35) return twice(() => notFixedYet(data, item, now));
    if (luck < 0.4) return twice(() => safetyNotToday(data, item, now));
    if (luck < 0.43) return twice(() => undoSafetyNotToday(data, item, now));
    if (luck < 0.5) return twice(() => safetyNotQuite(data, item, now));
    const said = one(["ok", "problem", "unsure", "na"] as const);
    twice(() => answerSafety(data, item, said, now));
  };
  const checkIn = () => {
    const answers = Object.fromEntries(CHECK_IN_QUESTIONS.map((q) => [q, upTo(4)])) as never;
    twice(() => saveCheckIn(data, { answers, note: text() }, now));
  };

  const ACTIONS: [string, number, () => unknown][] = [
    ["welcome", 0.2, welcome],
    ["lookBack", 6, lookBack],
    ["pause", 3, pause],
    ["decideWaiting", 1, decideWaiting],
    ["sort", 3, sort],
    ["spotFinished", 0.5, spotFinished],
    ["pileLeft", 1, pileLeft],
    ["maybe", 1, maybe],
    ["rooms", 3, rooms],
    ["lesson", 1.5, lesson],
    ["notebook", 2, notebook],
    ["inTheGlade", 3, inTheGlade],
    ["readPatterns", 1, readPatterns],
    ["seePattern", 1, seePattern],
    ["plans", 1, plans],
    ["onToday", 1, onToday],
    ["safety", 0.5, safety],
    ["checkIn", 0.3, checkIn],
  ];
  const all = ACTIONS.reduce((sum, [, weight]) => sum + weight, 0);

  for (let step = 0; step < steps; step++) {
    let at = roll() * all;
    const [name, , act] = ACTIONS.find(([, weight]) => (at -= weight) < 0) ?? ACTIONS[1]!;
    const start = now;
    did.push(`${name} at ${new Date(now).toString().slice(0, 24)}`);
    try {
      if (step === 0 && !profileOf(data).onrampDoneAt) welcome();
      closeDays();
      act();
      check(data, now, joined);
      if (step % 40 === 39) checkBackup(data, now);
    } catch (error) {
      const trail = did.slice(-6).join("\n  ");
      (error as Error).message += `\nSeed ${seed}, step ${step}, after:\n  ${trail}`;
      throw error;
    }
    now = Math.max(now, start) + upTo(12) * HOUR_MS;
    if (chance(0.02)) now += upTo(20) * DAY_MS; // Away for a while.
    if (chance(0.01)) now += one([-3, -1, 1, 400]) * DAY_MS; // The clock is set wrong, or a flight.
  }
  return { ...from, data, now, did };
}

/* ------------------------------------------------------- what is always true */

const practiceCount = (data: Data) =>
  Object.keys(data.pauses).length + Object.keys(data.sorts).length;

function must(ok: boolean, what: string): void {
  if (!ok) throw new Error(`Not true: ${what}`);
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const rewardsIn = (changes: Change[]) =>
  changes.flatMap((c) => (["ledger", "visits", "glade"].includes(c.collection) ? [c.id] : []));

/** Seeds and open parts only ever grow, whatever was done (I1 to I3). */
function checkRewards(before: Data, after: Data) {
  for (const [id, old] of Object.entries(before.ledger))
    must(after.ledger[id] === old, `the seeds for ${id} stay as they were`);
  const parts = gladeOf(after).areas;
  must(
    gladeOf(before).areas.every((a) => parts.includes(a)),
    "a part of the woods never closes",
  );
  for (const [id, old] of Object.entries(before.visits))
    must(!!after.visits[id] && (!old.seenAt || !!after.visits[id].seenAt), `visit ${id} stays`);
  must(journalDays(after) >= journalDays(before), "evenings are never taken back");
}
/** The second of two equal actions pays nothing and brings nobody. */
function checkSame(before: Data, after: Data) {
  must(same(Object.keys(before.ledger), Object.keys(after.ledger)), "nothing is paid twice");
  must(same(Object.keys(before.visits), Object.keys(after.visits)), "nobody comes twice");
  must(same(gladeOf(before).areas, gladeOf(after).areas), "no part opens twice");
}

/** Records looked at before. They are never changed in place, so once is enough. */
const readable = new WeakSet<object>();

/**
 * `joined`: two devices have come together. A milestone they reached between them is paid with the
 * next practice, and seeds that both had already spent leave the balance at nothing.
 */
export function check(data: Data, now: Ms, joined = false) {
  const today: DateKey = journalDateFor(now);
  const count = (c: (typeof COLLECTIONS)[number]) => Object.keys(data[c]).length;

  // Everything stored can be read again: by a backup, by another device, at the next start.
  for (const collection of COLLECTIONS)
    for (const [id, record] of Object.entries(data[collection])) {
      if (readable.has(record)) continue;
      readable.add(record);
      must(record.id === id, `${collection}/${id} is stored under its own id`);
      if (collection === "settings" || collection === "drafts") continue;
      const read = readRecord(collection, record, SCHEMA_VERSION);
      must(read !== null, `${collection}/${id} can be read: ${JSON.stringify(record)}`);
    }

  // What points at something finds it, or the person took it away themselves.
  for (const r of list(data, "reflections")) {
    must(
      r.pauseIds.every((p) => data.pauses[p]),
      "a look-back's Pauses exist",
    );
    must(
      r.sortIds.every((s) => data.sorts[s]),
      "a look-back's sessions exist",
    );
    const lines = [...r.cameIn, ...r.wentOut].map((x) => x.id);
    must(new Set(lines).size === lines.length, `every line of ${r.id} is there once`);
  }
  for (const s of list(data, "sorts")) must(!s.roomId || !!data.rooms[s.roomId], "a sorted room");
  for (const b of list(data, "maybeBoxes")) must(!b.sortId || !!data.sorts[b.sortId], "a box");
  for (const r of list(data, "roomRatings")) must(!!data.rooms[r.roomId], "a rated room exists");
  const { firstRoomId } = profileOf(data);
  must(!firstRoomId || !!data.rooms[firstRoomId], "the first room exists");

  // The glade.
  const glade = gladeOf(data);
  const things = glade.spots.filter((s) => s !== null);
  must(glade.spots.length === GLADE_SPOTS, "the glade has its spots");
  must(new Set(things).size === things.length, "nothing is in the glade twice");
  must(new Set(glade.areas).size === glade.areas.length, "a part is open once");
  const seeds = Object.values(data.ledger).reduce((sum, e) => sum + e.amount, 0);
  must(joined || seeds >= 0, "nobody spends seeds they don't have");
  const view = gladeView(data, today);
  must(seedBalance(data) === Math.max(0, seeds), "the balance is the sum of the ledger");
  must(joined || seeds <= TIN, "seeds never pile up");
  const kinds = view.flowers.map((f) => f.kind);
  must(new Set(kinds).size === kinds.length, "one patch of each kind");
  // Unless the clock was set back to before anyone came.
  const came = list(data, "visits").some((v) => journalDateFor(v.createdAt) <= today);
  must(view.here.length > 0 === came, "whoever came is still there");
  must(joined || rewardPractice(data, now).length === 0, "all the practice so far has been paid");
  for (const date of [today, addDays(today, -1)])
    must(
      !data.reflections[date] || !rewardReflection(data, date, now).length,
      "every look-back has been paid",
    );
  storiesSoFar(data);

  // The selectors agree with each other.
  const waiting = waitingList(data, now);
  const due = dueMaybeBoxes(data, today);
  must(
    openMaybeBoxes(data).length + closedMaybeBoxes(data).length === count("maybeBoxes"),
    "boxes",
  );
  must(activeRooms(data).length + archivedRooms(data).length === count("rooms"), "rooms add up");
  must(daysToRead(data).length === count("reflections"), "history has every look-back");
  must(
    leftDays(data).every(({ date }) => !data.reflections[date] && date <= today),
    "what left stands by itself only on a day without a look-back",
  );
  must(listMemories(data).length === count("memories"), "the notebook has every memory");
  must(ownRules(data).length + ownReframes(data).length === count("ownWords"), "and every word");
  for (const room of activeRooms(data))
    must(stepsInOrder(room).length === room.steps.length, "every step is on the list");
  const plan = todayPlan(data, now, DAYS);
  const doors = [plan.primary, ...plan.more, ...plan.helpNow].flatMap((a) => a.route ?? []);
  must(new Set(doors).size === doors.length, "Today has one door to each place");
  // The fourth stands where "1 more is waiting" would be.
  must(plan.more.length <= 3 || !plan.waiting.length, "Today is never a long list");
  must(plan.more.length <= 4 && plan.waiting.length !== 1, "nor one with a door to one more row");
  const sorting = plan.primary.kind === "place" && plan.primary.running;
  must(!sorting || !plan.more.length, "a sort that is running is the one thing on the page");
  const promised = [plan.primary, ...plan.more, ...plan.waiting].filter(
    (a) => a.kind === "waiting" || a.kind === "maybe",
  );
  must(
    plan.mood === "hard" ||
      sorting ||
      plan.primary.kind === "welcome" ||
      profileOf(data).audience !== "me" ||
      promised.length === waiting.filter((w) => w.due).length + due.length,
    "Today never hides what they said they would come back to",
  );
  for (const a of [plan.primary, ...plan.more]) {
    if (a.kind === "safety")
      must(safetyOf(data).answers[a.item] === a.state, "Today asks about a real problem");
    if (a.kind === "waiting")
      must(
        waiting.some((w) => w.due && w.pause.id === a.id),
        "Today asks about a thing whose time has come",
      );
    if (a.kind === "maybe")
      must(
        due.some((b) => b.id === a.id),
        "Today asks about a box whose day has come",
      );
    if (a.kind === "letGo")
      must(
        stillLeaving(data).some((l) => l.id === a.id),
        "Today asks about a real pile",
      );
    if (a.kind === "yesterday" || a.kind === "lookBack")
      must(canReflectOn(a.date, now), "Today offers a day that can be written");
  }

  must(
    !openLetter(data) || safetyOf(data).answers.housing === "problem",
    "the safety list knows about a letter that is open",
  );

  // The rest only has to work.
  const { toDecide, leaving, boxes } = whatsWaiting(data, now);
  must(
    toDecide.length === waiting.length &&
      leaving.length === stillLeaving(data).length &&
      boxes.length === openMaybeBoxes(data).length,
    "What's waiting has all of it",
  );
  [
    safetyNotes(data),
    needItLess(data, today),
    suggestRoadmapChange(data, today),
    roadmapOf(data),
    headline(data, today),
    whenItComesIn(data, today),
    whatPulls(data, today),
    whatHelped(data),
    reframesThatHelped(data),
    feelingsAround(data, today),
    guessVsReal(data),
    roomsOverTime(data),
    checkInTrend(data),
    checkInWorry(data),
    checkInChanges(data),
    checkInAlso(data),
    checkInSays(data),
    ...activeRooms(data).flatMap((room) => [startedPlaces(data, room.id), notesIn(data, room.id)]),
    ownEvidence(data, today),
    roomToRate(data, today),
    shareIdeas(data, today),
    openDays(data, now),
    safetySteps(data),
    supportNeeded(data),
    suggestSession(data, now),
    startedPlaces(data, undefined, now),
  ].forEach(freeze);
}

/**
 * What a new device has after bringing in a backup made at `now`: everything but the half-done
 * flows, and of the settings only those about the person. A time in the future, from a clock that was set back, becomes now.
 */
export function restored(data: Data, now: Ms): Data {
  const honest = ([id, r]: [string, { updatedAt: Ms }]) => [
    id,
    { ...r, updatedAt: Math.min(r.updatedAt, now) },
  ];
  const all = COLLECTIONS.map((c) => [c, Object.fromEntries(Object.entries(data[c]).map(honest))]);
  const { discreet } = settingsOf(data);
  const settings = discreet ? patchMain(emptyData(), "settings", { discreet }, now).value : null;
  return {
    ...(Object.fromEntries(all) as Data),
    settings: (settings ? { main: settings } : {}) as Data["settings"],
  };
}

export function checkBackup(data: Data, now: Ms) {
  const parsed = parseBackup(JSON.stringify(exportData(data, now, "0.1.0")));
  if (!parsed.ok) throw new Error(`Its own backup is ${parsed.problem}`);
  must(parsed.dropped === 0, "a backup has every record");
  must(!importChanges(data, parsed.backup, now).length, "the same file again changes nothing");
  const fresh = applyChanges(emptyData(), importChanges(emptyData(), parsed.backup, now));
  return { fresh, file: parsed.backup };
}
