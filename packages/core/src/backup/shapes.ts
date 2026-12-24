/**
 * Checks that a record from outside (a backup file, another device) has the shape the app expects,
 * so a damaged or hostile one is left out instead of crashing a screen later.
 *
 * The compiler keeps this in step with types/: a new field or a new allowed word there is an error
 * here until it is added. Fields these checks don't know are kept, not stripped, so an older app
 * never throws away what a newer one wrote.
 */
import { DRAFT_SHAPE, GLADE_SPOTS, MAIN } from "../data";
import type { MaybeLook } from "../maybe";
import type { PauseAsk, PauseDraft, PauseLength, PauseStep } from "../pause";
import type { KeptDay, ReflectionDraft, ReflectStep } from "../reflect";
import type { SortDraft, SortOther, SortPlan, SortStep } from "../sort";
import { isDateKey } from "../time";
import type {
  Arrived,
  Belief,
  CameIn,
  CheckInQuestionId,
  CollectionName,
  Collections,
  Draft,
  DraftName,
  Feeling,
  Glade,
  HabitKey,
  Id,
  LaterQuestions,
  LeavingPlan,
  LedgerKind,
  Letter,
  LetterFrom,
  LetterStepId,
  LetterWent,
  LessKind,
  OnToday,
  OtherWay,
  PastVisit,
  PauseAnswer,
  PauseQuestionId,
  PauseRecord,
  Place,
  RoomKind,
  RoomStep,
  Route,
  RuleOffer,
  Safety,
  SafetyAnswer,
  SafetyItem,
  Settings,
  SortCategory,
  SortPile,
  SortSession,
  Visit,
  WayOut,
  WentOut,
} from "../types";

type SafetyStepDone = NonNullable<NonNullable<Safety["stepsDone"]>[SafetyItem]>[number];
type Check = (value: unknown) => boolean;
type OptionalCheck = Check & { optional: true };
/** A check for every field of T. One that may be missing has to be wrapped in optional(). */
type Fields<T> = { [K in keyof T]-?: object extends Pick<T, K> ? OptionalCheck : Check };

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** No field in the app is this long. Far more than anyone types, because a longer one is left out. */
const text: Check = (v) => typeof v === "string" && v.length <= 1_000_000;
const flag: Check = (v) => typeof v === "boolean";
const number: Check = (v) => typeof v === "number" && Number.isFinite(v);
/** Another record's id, or a visitor's or a thing's name. It gets looked up in a plain object. */
const ref: Check = (v) => typeof v === "string" && v.length <= 200 && !(v in Object.prototype);
/** A moment JavaScript can turn into a date, in whole milliseconds. */
export const isTime: Check = (v) =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 8.64e15;
const time = isTime;
const day: Check = isDateKey;
const between =
  (low: number, high: number): Check =>
  (v) =>
    Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const maybe =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
/** For a field that may be missing: `line: optional(number)`. */
export const optional = (check: Check): OptionalCheck =>
  Object.assign((v: unknown) => v === undefined || check(v), { optional: true as const });
const list =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const map =
  (key: Check, value: Check): Check =>
  (v) =>
    isObject(v) && Object.entries(v).every(([k, x]) => key(k) && value(x));
/** One of the words of a union type. Leaving one out, or adding a wrong one, doesn't compile. */
function word<T extends string>(words: Record<T, true>): Check {
  const known = new Set(Object.keys(words));
  return (v) => typeof v === "string" && known.has(v);
}
function shape<T>(fields: Fields<T>): Check {
  const checks = Object.entries(fields) as [string, Check][];
  return (v) => isObject(v) && checks.every(([key, check]) => check(v[key]));
}

const belief = word<Belief>({
  emotional: true,
  memory: true,
  control: true,
  responsibility: true,
  deal: true,
  repair: true,
  paid: true,
  notMine: true,
});
const route = word<Route>({ bought: true, free: true, gift: true, found: true });
const place = word<Place>({
  shop: true,
  online: true,
  post: true,
  thrift: true,
  curbside: true,
  freeTable: true,
  person: true,
  home: true,
  other: true,
});
const feeling = word<Feeling>({
  calm: true,
  hopeful: true,
  proud: true,
  tired: true,
  lonely: true,
  anxious: true,
  sad: true,
  angry: true,
  ashamed: true,
  bored: true,
  overwhelmed: true,
  irritated: true,
});
const category = word<SortCategory>({
  rubbish: true,
  packaging: true,
  junkMail: true,
  expiredFood: true,
  papers: true,
  clothes: true,
  kitchen: true,
  books: true,
  craft: true,
  electronics: true,
  tools: true,
  furniture: true,
  gifts: true,
  keepsakes: true,
  newThings: true,
  mixed: true,
});
const ways = {
  donate: true,
  giveTo: true,
  putOut: true,
  recycle: true,
  bin: true,
  sell: true,
  return: true,
} as const;
const way = word<WayOut>(ways);
const wentWay = word<NonNullable<WentOut["way"]>>({ ...ways, others: true });
const pile = word<SortPile>({ keep: true, letGo: true, maybe: true });
const habit = word<HabitKey>({ reflect: true, pause: true, sort: true, place: true, safe: true });
const pauseQuestion = word<PauseQuestionId>({
  alreadyHave: true,
  useSoon: true,
  whereLive: true,
  getLater: true,
  helpsGoal: true,
  canPay: true,
  replacesLost: true,
});
const pauseAnswer = word<PauseAnswer>({ yes: true, no: true, unsure: true });
const roomKind = word<RoomKind>({
  kitchen: true,
  bedroom: true,
  bathroom: true,
  living: true,
  hall: true,
  dining: true,
  office: true,
  garage: true,
  outside: true,
  other: true,
});
const safetyItem = word<SafetyItem>({
  exits: true,
  paths: true,
  stairs: true,
  stove: true,
  heaters: true,
  alarms: true,
  outlets: true,
  bathroom: true,
  bed: true,
  water: true,
  housing: true,
});
const safetyAnswer = word<SafetyAnswer>({ ok: true, problem: true, unsure: true, na: true });
const letterFrom = word<LetterFrom>({ landlord: true, city: true, court: true, unsure: true });
const letterStep = word<LetterStepId>({
  who: true,
  call: true,
  clerk: true,
  legal: true,
  note: true,
  answer: true,
  names: true,
  someone: true,
  list: true,
});
const letterWent = word<LetterWent>({ passed: true, back: true, else: true });
const ledgerKind = word<LedgerKind>({
  welcome: true,
  journal: true,
  practice: true,
  stamp: true,
  journalMilestone: true,
  practiceMilestone: true,
  spend: true,
});

const rating = between(0, 10);
const answers = map(text, (v) => text(v) || number(v) || list(text)(v));
const plan = {
  when: day,
  done: flag,
  leftOn: optional(day),
  notToday: optional(day),
  backBy: optional(day),
  lateSaid: optional(flag),
  offTheDays: optional(flag),
};
const leavingPlan = shape<LeavingPlan>({ ...plan, way });
const stamped = { id: ref, createdAt: time, updatedAt: time };
/** The single records. Under any other id they would never be read. */
const single = { ...stamped, id: (v: unknown) => v === MAIN };

const reminder = shape<Settings["reminder"]>({
  on: flag,
  time: text,
  weekdays: list(between(0, 6)),
});

/** What a look-back says, saved or not. */
const daySays: Fields<ReflectionDraft> = {
  id: day,
  cameIn: list(shape<CameIn>({ id: ref, what: text, route: maybe(route), pauseId: maybe(ref) })),
  wentOut: list(shape<WentOut>({ id: ref, what: text, way: maybe(wentWay), sortId: maybe(ref) })),
  pauseIds: list(ref),
  sortIds: list(ref),
  boxIds: optional(list(ref)),
  arrived: optional(list(shape<Arrived>({ id: ref, what: text }))),
  urgesRidden: number,
  feelings: list(feeling),
  beliefs: list(belief),
  reframe: text,
  question: optional(text),
  keepThought: optional(flag),
  thoughtShown: optional(text),
  thingsTakenOut: optional(flag),
  linesOut: optional(list(text)),
  learned: text,
  dayRating: maybe(between(1, 5)),
};

/** All but drafts, which are checked by what was left halfway: see `isDraft`. */
type Checked = Exclude<CollectionName, "drafts">;
const theme = word<Settings["theme"]>({ system: true, light: true, dark: true });
const textSize = word<Settings["textSize"]>({ normal: true, large: true, larger: true });
const SHAPES: { [C in Checked]: Check } = {
  profile: shape<Collections["profile"]>({
    ...single,
    audience: word({ me: true, supporter: true }),
    values: list(text),
    why: text,
    acquires: list(route),
    answers,
    roadmap: list(habit),
    firstRoomId: maybe(ref),
    onrampDoneAt: maybe(time),
    acknowledgedAt: maybe(time),
    roadmapAskedOn: optional(day),
    settled: optional(list(habit)),
    helped: optional(list(ref)),
    patternsShown: optional(list(ref)),
    ruleOffered: optional(word<RuleOffer>({ online: true, night: true })),
    patternToday: optional(shape({ on: day, keys: list(ref) })),
    asked: optional(map(word<LaterQuestions>({ habits: true, home: true }), day)),
    liveTogether: optional(
      word<NonNullable<Collections["profile"]["liveTogether"]>>({
        yes: true,
        no: true,
        skipped: true,
      }),
    ),
    pastVisits: optional(
      list(shape<PastVisit>({ on: day, together: text, note: text, wroteOn: optional(day) })),
    ),
    theirTown: optional(shape({ police: text, fire: text })),
    lookedAt: optional(map(word({ fight: true, visit: true }), day)),
  }),
  // Never in a file and never sent: this check is for the app's own storage.
  settings: shape<Settings>({
    ...single,
    theme,
    textSize,
    reduceMotion: flag,
    haptics: flag,
    reminder,
    nudge: reminder,
    discreet: flag,
    shortLookBack: optional(flag),
    backedUpAt: optional(time),
    unreadableSeen: optional(between(0, 1_000_000)),
    nudgeAskAgain: optional(day),
    askedOn: optional(day),
    onToday: optional(
      map(ref, shape<OnToday>({ days: between(0, 1_000_000), last: day, back: optional(day) })),
    ),
    reminderOffered: optional(day),
    hidingOffered: optional(day),
    lessAskAgain: optional(
      map(word<LessKind>({ fewerReminders: true, shorterLookBack: true, nextHabit: true }), day),
    ),
    lessonsShown: optional(map(ref, shape({ days: between(0, 1_000_000), last: day }))),
  }),
  course: shape<Collections["course"]>({
    ...stamped,
    cardIndex: between(0, 1000),
    furthest: between(0, 1000),
    answers,
    completedAt: maybe(time),
  }),
  pauses: shape<PauseRecord>({
    ...stamped,
    journalDate: day,
    item: text,
    photoId: maybe(ref),
    place,
    placeSkipped: optional(flag),
    route,
    price: maybe(number),
    answers: map(pauseQuestion, pauseAnswer),
    homeSpot: text,
    verdict: maybe(word({ needed: true, notNeeded: true, between: true })),
    verdictChanged: flag,
    beliefs: list(belief),
    feeling: maybe(feeling),
    reframesSeen: list(ref),
    reframeHelped: maybe(ref),
    urgeBefore: maybe(rating),
    urgeAfter: maybe(rating),
    messageToSelf: text,
    outcome: word({ left: true, waiting: true, took: true }),
    waitUntil: maybe(day),
    waitFrom: optional(number),
    waitResult: maybe(word({ left: true, took: true })),
    practiceTrip: flag,
    letGoWhat: optional(text),
    // What makes room for it goes some way nobody asks about. The thing itself has one.
    letGoPlan: optional(maybe(shape<LeavingPlan>({ ...plan, way: maybe(way) }))),
    endedUp: optional(
      word<NonNullable<PauseRecord["endedUp"]>>({
        hasPlace: true,
        notYet: true,
        leftAgain: true,
        sendingBack: true,
        skipped: true,
      }),
    ),
    askWhereOn: optional(day),
    decidedOn: optional(day),
  }),
  sorts: shape<SortSession>({
    ...stamped,
    journalDate: day,
    area: text,
    roomId: maybe(ref),
    category,
    plannedMinutes: number,
    actualSeconds: number,
    predicted: maybe(rating),
    peak: maybe(rating),
    end: maybe(rating),
    counts: maybe(
      shape<NonNullable<SortSession["counts"]>>({ keep: number, letGo: number, maybe: number }),
    ),
    beliefs: list(belief),
    hardest: text,
    easier: text,
    reframeHelped: maybe(ref),
    letGoPlan: maybe(leavingPlan),
    letGoWhat: optional(text),
    alsoLeaves: optional(list(shape<OtherWay>({ what: text, plan: maybe(leavingPlan) }))),
    piles: optional(list(pile)),
    maybeBoxId: maybe(ref),
    stoppedEarly: flag,
    firstTry: flag,
    unfinished: optional(flag),
    leaveAlone: optional(word({ tooMuch: true, putAway: true })),
  }),
  maybeBoxes: shape<Collections["maybeBoxes"]>({
    ...stamped,
    journalDate: day,
    label: text,
    where: text,
    revisitOn: day,
    sortId: maybe(ref),
    neededAnything: maybe(flag),
    outcome: maybe(word({ letGo: true, keptSome: true, waitMore: true })),
    revisitedAt: maybe(time),
    note: text,
    notToday: optional(day),
    letGoPlan: optional(maybe(leavingPlan)),
    tookOut: optional(flag),
  }),
  memories: shape<Collections["memories"]>({
    ...stamped,
    journalDate: day,
    item: text,
    sentence: text,
    photoId: maybe(ref),
  }),
  ownWords: shape<Collections["ownWords"]>({
    ...stamped,
    kind: word({ reframe: true, rule: true }),
    text,
    belief: maybe(belief),
    notAgain: optional(flag),
    about: optional(ref),
  }),
  reflections: shape<Collections["reflections"]>({ ...stamped, ...daySays }),
  rooms: shape<Collections["rooms"]>({
    ...stamped,
    name: text,
    kind: roomKind,
    purpose: text,
    steps: list(shape<RoomStep>({ id: ref, text, safety: flag, doneAt: maybe(time) })),
    order: number,
    archived: flag,
  }),
  roomRatings: shape<Collections["roomRatings"]>({
    ...stamped,
    roomId: ref,
    journalDate: day,
    use: between(1, 5),
    note: text,
  }),
  safety: shape<Collections["safety"]>({
    ...single,
    answers: map(safetyItem, safetyAnswer),
    fixedAt: map(safetyItem, time),
    stepsDone: optional(map(safetyItem, list(shape<SafetyStepDone>({ text, doneAt: time })))),
    notToday: optional(day),
    putOff: optional(map(safetyItem, day)),
    again: optional(map(safetyItem, time)),
    notQuite: optional(map(safetyItem, time)),
    letters: optional(
      list(
        shape<Letter>({
          from: letterFrom,
          day: maybe(day),
          about: text,
          savedAt: time,
          done: list(
            shape<Letter["done"][number]>({ step: letterStep, doneAt: time, day: optional(day) }),
          ),
          went: optional(
            list(
              shape<NonNullable<Letter["went"]>[number]>({ day, how: maybe(letterWent), at: time }),
            ),
          ),
          settledAt: optional(time),
        }),
      ),
    ),
  }),
  checkIns: shape<Collections["checkIns"]>({
    ...stamped,
    journalDate: day,
    answers: shape<Collections["checkIns"]["answers"]>({
      space: between(0, 4),
      lettingGo: between(0, 4),
      bringingIn: between(0, 4),
      distress: between(0, 4),
      life: between(0, 4),
    }),
    note: text,
  }),
  ledger: shape<Collections["ledger"]>({
    ...stamped,
    kind: ledgerKind,
    amount: between(-1_000_000, 1_000_000),
    journalDate: day,
  }),
  visits: shape<Visit>({
    ...stamped,
    journalDate: day,
    visitorId: ref,
    chapter: between(0, 1000),
    line: optional(between(0, 1_000_000)),
    offer: maybe(
      shape<NonNullable<Visit["offer"]>>({
        kind: word({ gives: true, asks: true }),
        thingId: ref,
      }),
    ),
    offerResult: maybe(word({ accepted: true, declined: true, passedOn: true })),
    seenAt: maybe(time),
  }),
  glade: shape<Glade>({
    ...single,
    spots: (v) => list(maybe(ref))(v) && (v as unknown[]).length === GLADE_SPOTS,
    springUntil: maybe(day),
    areas: list(ref),
    roomsRewarded: optional(list(ref)),
    flowers: list(shape<Glade["flowers"][number]>({ kind: ref, plantedOn: day, until: day })),
    meal: maybe(shape<NonNullable<Glade["meal"]>>({ visitorId: ref, setOn: day })),
    birdsUntil: optional(maybe(day)),
    salt: text,
  }),
  thankYous: shape<Collections["thankYous"]>({
    ...stamped,
    journalDate: day,
    visitorId: ref,
    thingId: ref,
    text,
  }),
};

/** The settings that go along in a backup file, because they are about the person and not the phone. */
export type OwnSettings = Pick<
  Settings,
  "textSize" | "theme" | "reduceMotion" | "discreet" | "shortLookBack"
>;
const OWN_SETTINGS: Fields<OwnSettings> = {
  textSize,
  theme,
  reduceMotion: flag,
  discreet: flag,
  shortLookBack: optional(flag),
};
export const OWN_SETTING_NAMES = Object.keys(OWN_SETTINGS) as (keyof OwnSettings)[];
export const areOwnSettings = shape<OwnSettings>(OWN_SETTINGS) as (v: unknown) => v is OwnSettings;

/**
 * Records are looked up by id in plain objects, so "constructor" and friends can't be ids. Nor can
 * control characters and half emoji, which the online copy could not store.
 */
const isId = (id: unknown): id is Id =>
  ref(id) && !/^$|[\u0000-\u001f\ud800-\udfff]/.test(id as string);

/** Nothing in types/ is nested deeper than this. Stops a file built to exhaust the phone. */
const MAX_DEPTH = 6;
const shallow = (v: unknown, left = MAX_DEPTH): boolean =>
  typeof v !== "object" ||
  v === null ||
  (left > 0 && Object.values(v).every((x) => shallow(x, left - 1)));

/** True when `value` can safely be stored as a record of this collection. */
export function isRecord<C extends CollectionName>(
  collection: C,
  value: unknown,
): value is Collections[C] {
  const check = SHAPES[collection as Checked] as Check | undefined;
  return !!check && isObject(value) && isId(value.id) && shallow(value) && check(value);
}

/* ------------------------------------------------------ what was left halfway */

const trail =
  (step: Check): Check =>
  (v) =>
    list(step)(v) && (v as unknown[]).length > 0;
const asks: Record<PauseAsk, true> = {
  alreadyHave: true,
  useSoon: true,
  whereLive: true,
  getLater: true,
  helpsGoal: true,
  canPay: true,
  whichRoom: true,
};
const pauseStep = word<PauseStep>({
  ...asks,
  spot: true,
  item: true,
  trip: true,
  urge: true,
  reframes: true,
  ride: true,
  urgeAgain: true,
  choice: true,
  done: true,
});
const sortStep = word<SortStep>({
  area: true,
  guess: true,
  sorting: true,
  piles: true,
  plan: true,
  maybe: true,
  after: true,
  notes: true,
  done: true,
});
const reflectStep = word<ReflectStep>({
  brief: true,
  cameIn: true,
  wentOut: true,
  day: true,
  felt: true,
  thought: true,
  family: true,
});
const questions: Record<CheckInQuestionId, true> = {
  space: true,
  lettingGo: true,
  bringingIn: true,
  distress: true,
  life: true,
};
/** How something leaves, while they are saying it. */
const planBegun = { way: maybe(way), when: day, backBy: optional(day) };
const next = maybe(
  word<NonNullable<MaybeLook["next"]>>({ letGo: true, keptSome: true, waitMore: true }),
);

type Flow = Exclude<DraftName, `words:${string}`>;
const HALFWAY: { [N in Flow]: Check } = {
  pause: shape<PauseDraft>({
    id: ref,
    startedAt: time,
    length: word<PauseLength>({ quick: true, full: true, trip: true }),
    talk: flag,
    trail: trail(pauseStep),
    asks: list(word<PauseAsk>(asks)),
    roomId: maybe(ref),
    item: text,
    photoId: maybe(ref),
    place: maybe(place),
    route: maybe(route),
    price: maybe(number),
    priceTyped: optional(text),
    answers: map(pauseQuestion, pauseAnswer),
    homeSpot: text,
    beliefs: list(belief),
    feeling: maybe(feeling),
    reframesSeen: list(ref),
    reframeHelped: maybe(ref),
    urgeBefore: maybe(rating),
    urgeAfter: maybe(rating),
    messageToSelf: text,
    outcome: maybe(word({ left: true, waiting: true, took: true })),
    waitUntil: maybe(day),
    waitFrom: maybe(number),
  }),
  sort: shape<SortDraft>({
    id: ref,
    startedAt: time,
    trail: trail(sortStep),
    area: text,
    roomId: maybe(ref),
    category,
    minutes: number,
    predicted: maybe(rating),
    timer: shape<SortDraft["timer"]>({ startedAt: maybe(time), counted: number }),
    earlier: optional(number),
    peak: maybe(rating),
    end: maybe(rating),
    piles: list(pile),
    beliefs: list(belief),
    hardest: text,
    easier: text,
    reframeHelped: maybe(ref),
    plan: maybe(shape<SortPlan>(planBegun)),
    what: optional(text),
    others: optional(list(shape<SortOther>({ ...planBegun, what: text }))),
    adding: optional(maybe(shape<SortOther>({ ...planBegun, what: text }))),
    planned: optional(flag),
    maybe: maybe(
      shape<NonNullable<SortDraft["maybe"]>>({ label: text, where: text, revisitOn: day }),
    ),
    beforeLetter: optional(day),
    boxed: optional(flag),
    unfinished: optional(flag),
    tooMuch: optional(flag),
    leaveAlone: optional(word({ putAway: true })),
  }),
  checkIn: shape({
    step: word({ ...questions, note: true }),
    answers: map(word<CheckInQuestionId>(questions), between(0, 4)),
    note: text,
  }),
  lookBack: map(
    day,
    shape<KeptDay>({
      draft: shape<ReflectionDraft>(daySays),
      base: optional(shape<ReflectionDraft>(daySays)),
      step: reflectStep,
      seen: optional(list(reflectStep)),
      at: time,
    }),
  ),
  maybe: map(
    ref,
    shape<MaybeLook>({
      step: word<MaybeLook["step"]>({ needed: true, next: true, rest: true, plan: true }),
      needed: maybe(flag),
      next,
      rest: optional(next),
      until: day,
      note: text,
      plan: optional(maybe(shape<NonNullable<MaybeLook["plan"]>>(planBegun))),
    }),
  ),
};
/** Words typed on a page. The page takes only what it knows (the app's useDraft). */
const typed: Check = (v) => (isObject(v) ? Object.keys(v).every(ref) : text(v));

/** True when `value` is something left halfway that this app can go on from. */
export function isDraft(value: unknown): value is Draft {
  if (!isObject(value) || !isId(value.id) || !shallow(value)) return false;
  if (value.shape !== DRAFT_SHAPE || !isTime(value.createdAt) || !isTime(value.updatedAt))
    return false;
  const check = value.id.startsWith("words:") ? typed : HALFWAY[value.id as Flow];
  return !!check && check(value.value);
}
