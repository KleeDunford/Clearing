/**
 * Preview only: three weeks in the life of an invented person, up to last night, so that Patterns,
 * Rooms and the Clearing can be seen without waiting three weeks. Nobody's real days are in here.
 *
 * Every record comes from the same rules the screens use, at the time it would have been made. A
 * normal build leaves this file out (see screens/settings/index.tsx).
 */
import { ME_DAYS } from "@clearing/content/course";
import { thankYouNote } from "@clearing/content/glade";
import {
  addDays,
  addMemory,
  addOwnWords,
  addRoom,
  addStep,
  answerLeaving,
  answerSafety,
  applyChanges,
  closeLater,
  currentLesson,
  draftReflection,
  emptyData,
  finishDay,
  finishOnramp,
  journalDateFor,
  leavingToAsk,
  makeId,
  markVisitSeen,
  MINUTE_MS,
  newOnramp,
  newPauseDraft,
  newSortDraft,
  openOffer,
  patchMain,
  plantFlowers,
  profileOf,
  rateRoom,
  resolveWaiting,
  respondToOffer,
  saveCheckIn,
  savePause,
  saveReflection,
  saveSort,
  toggleStep,
  visitorsHere,
  weekdayOf,
} from "@clearing/core";
import type {
  Change,
  Data,
  DateKey,
  Feeling,
  Ms,
  PauseDraft,
  PausePrefill,
  ReflectionDraft,
  RoomUse,
  SafetyAnswer,
  SafetyItem,
  SortDraft,
} from "@clearing/core";

const DAYS = 21;

/* ---------------------------------------------------------------- the script */

interface Tempted extends PausePrefill {
  /** 0 is Sunday, and which of the three such days it was. */
  on: [weekday: number, week: 0 | 1 | 2];
  at: [hour: number, minute: number];
  then: Partial<PauseDraft> & Pick<PauseDraft, "outcome">;
}

/**
 * Saturdays, and mornings, come up more than the rest. Three weeks are too few for Patterns to name
 * them, which is as it would be for anybody.
 */
const TEMPTED: Tempted[] = [
  {
    on: [1, 0],
    at: [8, 40],
    item: "A standing lamp",
    place: "curbside",
    then: { outcome: "took", beliefs: ["responsibility"], feeling: "lonely", urgeBefore: 8 },
  },
  {
    on: [4, 0],
    at: [15, 10],
    item: "A neighbor’s old plates",
    place: "person",
    then: {
      outcome: "left",
      beliefs: ["emotional"],
      feeling: "anxious",
      urgeBefore: 6,
      urgeAfter: 4,
    },
  },
  {
    on: [6, 0],
    at: [9, 30],
    item: "A wicker chair",
    place: "thrift",
    price: 12,
    then: {
      outcome: "waiting",
      beliefs: ["responsibility", "emotional"],
      feeling: "lonely",
      urgeBefore: 8,
      urgeAfter: 6,
    },
  },
  {
    on: [0, 1],
    at: [10, 30],
    item: "Two blue mugs",
    place: "shop",
    price: 9,
    then: {
      outcome: "left",
      beliefs: ["emotional"],
      feeling: "bored",
      urgeBefore: 5,
      urgeAfter: 2,
    },
  },
  {
    on: [2, 1],
    at: [12, 20],
    item: "Magazines from the library table",
    place: "freeTable",
    then: {
      outcome: "left",
      beliefs: ["responsibility"],
      feeling: "lonely",
      urgeBefore: 6,
      urgeAfter: 3,
      reframeHelped: "today-comes-too",
    },
  },
  {
    on: [5, 1],
    at: [18, 40],
    item: "A winter coat that fits",
    place: "online",
    price: 45,
    homeSpot: "The hook by the door",
    then: { outcome: "took", feeling: "calm", urgeBefore: 4 },
  },
  {
    on: [6, 1],
    at: [10, 0],
    item: "A box of picture frames",
    place: "thrift",
    price: 5,
    then: {
      outcome: "took",
      beliefs: ["responsibility"],
      feeling: "lonely",
      urgeBefore: 9,
      urgeAfter: 8,
    },
  },
  {
    on: [3, 2],
    at: [19, 5],
    item: "Another set of storage bins",
    place: "online",
    price: 30,
    then: {
      outcome: "waiting",
      beliefs: ["control"],
      feeling: "overwhelmed",
      urgeBefore: 7,
      urgeAfter: 5,
    },
  },
  {
    on: [6, 2],
    at: [9, 45],
    item: "A sewing machine that needs a part",
    place: "thrift",
    price: 20,
    then: {
      outcome: "left",
      beliefs: ["responsibility", "emotional"],
      feeling: "hopeful",
      urgeBefore: 7,
      urgeAfter: 3,
      reframeHelped: "a-plan-you-had",
      messageToSelf: "I can look at it here. It doesn’t have to be mine.",
    },
  },
];

type RoomName = "kitchen" | "living" | "bedroom";

interface Sorted extends Pick<
  SortDraft,
  "area" | "category" | "minutes" | "predicted" | "peak" | "end" | "piles"
> {
  day: number;
  room: RoomName;
  more?: Partial<SortDraft>;
}

/** Usually easier than the guess, and once harder, as it is for most people. */
const SORTED: Sorted[] = [
  {
    day: 3,
    room: "kitchen",
    area: "The mail by the door",
    category: "junkMail",
    minutes: 10,
    predicted: 6,
    peak: 5,
    end: 3,
    piles: ["keep", "letGo"],
  },
  {
    day: 6,
    room: "bedroom",
    area: "One bag by the bed",
    category: "mixed",
    minutes: 10,
    predicted: 7,
    peak: 5,
    end: 4,
    piles: ["keep", "letGo", "maybe"],
    more: { beliefs: ["responsibility"], easier: "The second half went by itself" },
  },
  {
    day: 8,
    room: "kitchen",
    area: "The spice shelf",
    category: "expiredFood",
    minutes: 10,
    predicted: 5,
    peak: 4,
    end: 2,
    piles: ["keep", "letGo"],
  },
  {
    day: 11,
    room: "living",
    area: "The chair with the coats",
    category: "clothes",
    minutes: 15,
    predicted: 7,
    peak: 6,
    end: 3,
    piles: ["keep", "letGo"],
    more: { beliefs: ["memory"], hardest: "The gray one was Mom’s" },
  },
  {
    day: 14,
    room: "bedroom",
    area: "Dad’s letters",
    category: "keepsakes",
    minutes: 15,
    predicted: 6,
    peak: 8,
    end: 5,
    piles: ["keep"],
    more: { beliefs: ["memory", "emotional"], hardest: "His handwriting" },
  },
  {
    day: 16,
    room: "living",
    area: "The top of the piano",
    category: "papers",
    minutes: 15,
    predicted: 7,
    peak: 5,
    end: 2,
    piles: ["keep", "letGo"],
    more: { easier: "Most of it was old programs" },
  },
  {
    day: 19,
    room: "kitchen",
    area: "Under the sink",
    category: "mixed",
    minutes: 15,
    predicted: 5,
    peak: 3,
    end: 1,
    piles: ["keep", "letGo"],
  },
];

const RATED: { day: number; room: RoomName; use: RoomUse; note: string }[] = [
  { day: 0, room: "kitchen", use: 2, note: "" },
  { day: 2, room: "living", use: 2, note: "" },
  { day: 5, room: "bedroom", use: 3, note: "" },
  { day: 8, room: "kitchen", use: 3, note: "I can reach the stove" },
  { day: 12, room: "bedroom", use: 2, note: "Laundry on the bed again" },
  { day: 13, room: "living", use: 2, note: "" },
  { day: 15, room: "kitchen", use: 3, note: "" },
  { day: 19, room: "living", use: 3, note: "Two people can sit down" },
  { day: 20, room: "bedroom", use: 3, note: "" },
];

/** What each evening was like. Null: no look-back that day. */
const EVENINGS: (
  | (Pick<ReflectionDraft, "feelings" | "dayRating"> &
      Partial<Pick<ReflectionDraft, "reframe" | "learned" | "keepThought">>)
  | null
)[] = [
  { feelings: ["hopeful"], dayRating: 4 },
  { feelings: ["tired"], dayRating: 3 },
  { feelings: ["calm"], dayRating: 4 },
  { feelings: ["proud", "tired"], dayRating: 4, learned: "It was over sooner than I thought" },
  null,
  { feelings: ["tired"], dayRating: 3 },
  { feelings: ["calm", "hopeful"], dayRating: 4 },
  { feelings: ["sad"], dayRating: 2 },
  { feelings: ["calm"], dayRating: 4 },
  null,
  { feelings: ["tired"], dayRating: 3 },
  { feelings: ["sad", "proud"], dayRating: 3, learned: "I can be sad and still do it" },
  { feelings: ["overwhelmed"], dayRating: 2 },
  { feelings: ["calm"], dayRating: 4 },
  {
    feelings: ["sad"],
    dayRating: 2,
    reframe: "The letters stay. That’s allowed.",
    keepThought: true,
  },
  { feelings: ["calm", "hopeful"], dayRating: 4 },
  { feelings: ["proud"], dayRating: 5, learned: "The feeling goes down by itself" },
  null,
  { feelings: ["calm"], dayRating: 4 },
  { feelings: ["proud", "calm"], dayRating: 4 },
  {
    feelings: ["hopeful"],
    dayRating: 4,
    reframe: "I liked looking. I didn’t need to have it.",
    keepThought: true,
  },
];

const NO_LESSON = [5, 9, 13];
const LESSONS = 8;

const SAFETY: [SafetyItem, SafetyAnswer][] = [
  ["exits", "ok"],
  ["paths", "problem"],
  ["heaters", "ok"],
  ["stove", "ok"],
  ["alarms", "problem"],
  ["outlets", "unsure"],
  ["stairs", "na"],
  ["water", "ok"],
  ["bathroom", "ok"],
  ["bed", "ok"],
];

/* ------------------------------------------------------------------ living it */

/** A moment on a calendar day, on the clock on the wall. */
function clock(date: DateKey, hour: number, minute = 0): Ms {
  const [y = 1970, m = 1, d = 1] = date.split("-").map(Number);
  return new Date(y, m - 1, d, hour, minute).getTime();
}

/** All the records of the three weeks that ended last night. */
export function exampleDays(now: Ms): Change[] {
  const today = journalDateFor(now);
  const dates = Array.from({ length: DAYS }, (_, i) => addDays(today, i - DAYS));
  const all: Change[] = [];
  let data: Data = emptyData();
  const add = (changes: Change[]) => {
    all.push(...changes);
    data = applyChanges(data, changes);
  };

  const first = clock(dates[0]!, 10);
  add(
    finishOnramp(
      data,
      {
        ...newOnramp(),
        audience: "me",
        why: "I’d like to have my sister to stay",
        room: { kind: "kitchen", name: "Kitchen", purpose: "Cook a real meal" },
        safety: "ok",
        firstTry: {
          thing: "An old receipt",
          predicted: 6,
          decision: "letGo",
          end: 2,
          startedAt: first - 2 * MINUTE_MS,
          endedAt: first,
        },
      },
      first,
    ),
  );
  // The short questions of the second and third day, answered.
  add([
    patchMain(
      data,
      "profile",
      {
        values: ["Have someone over for coffee", "Cook a real meal"],
        acquires: ["free", "bought"],
        answers: { incoming: "often", deciding: "sometimes", noPlace: "sometimes" },
      },
      first,
    ),
  ]);
  add(closeLater(data, "habits", true, first));
  add(closeLater(data, "home", true, first));
  const rooms: Record<RoomName, string> = {
    kitchen: profileOf(data).firstRoomId!,
    living: makeId(first, "living"),
    bedroom: makeId(first, "bedroom"),
  };

  dates.forEach((date, day) => {
    const at = (hour: number, minute = 0) => clock(date, hour, minute);
    morning(data, day, at(8, 15)).forEach((step) => add(step(data)));
    around(day, rooms, at).forEach((step) => add(step(data)));

    if (!NO_LESSON.includes(day) && Object.keys(data.course).length < LESSONS) {
      const lesson = currentLesson(data, ME_DAYS, "me", date);
      const answers: Record<string, string[]> =
        lesson?.day.id === "me-3" ? { pulls: ["responsibility", "memory"] } : {};
      if (lesson) add(finishDay(data, lesson.day, answers, at(11)));
    }

    for (const t of TEMPTED) {
      const { on, at: time, then, ...prefill } = t;
      if (dates.filter((d) => weekdayOf(d) === on[0])[on[1]] !== date) continue;
      const moment = at(...time);
      const draft = newPauseDraft(moment, t.item ?? "", { ...prefill, length: "full" });
      // The first wait is over in the script. The other one comes due tomorrow.
      const waitUntil =
        then.outcome !== "waiting" ? null : on[1] === 0 ? addDays(date, 7) : addDays(today, 1);
      add(savePause(data, { ...draft, ...then, waitUntil }, moment));
    }
    for (const p of Object.values(data.pauses))
      if (p.outcome === "waiting" && p.waitResult === null && p.waitUntil === date)
        add(resolveWaiting(data, p.id, "left", at(17)));

    for (const { day: on, room, more, ...sort } of SORTED) {
      if (on !== day) continue;
      const moment = at(16, 30);
      const letGo = sort.piles.includes("letGo");
      add(
        saveSort(
          data,
          {
            ...newSortDraft(data, moment, sort.area, { roomId: rooms[room] }),
            ...sort,
            ...more,
            timer: { startedAt: null, counted: sort.minutes * MINUTE_MS },
            plan: letGo ? { way: wayFor(sort.category), when: date } : null,
            planned: letGo,
            maybe: sort.piles.includes("maybe")
              ? { label: "From beside the bed", where: "The hall closet", revisitOn: today }
              : null,
            boxed: sort.piles.includes("maybe"),
          },
          moment,
        ),
      );
    }
    // What was to go is gone by the evening. Only the last pile is still asked about.
    if (day !== LAST_SORT)
      for (const it of leavingToAsk(data, at(19)))
        add(answerLeaving(data, { from: it.from, id: it.id }, "left", at(19)));

    const evening = EVENINGS[day];
    if (evening) {
      const moment = at(20, 5 + ((day * 7) % 40));
      const draft = draftReflection(data, date, moment);
      const feelings: Feeling[] = [...new Set([...evening.feelings, ...felt(data, date)])];
      add(saveReflection(data, { ...draft, ...evening, feelings }, moment));
    }
  });
  return all;
}

/** The last day with a sort in it. */
const LAST_SORT = Math.max(...SORTED.map((sort) => sort.day));

const wayFor = (category: SortDraft["category"]) =>
  category === "clothes" ? "donate" : category === "expiredFood" ? "bin" : "recycle";

/** What they said they felt when something tempted them that day. */
const felt = (data: Data, date: DateKey): Feeling[] =>
  Object.values(data.pauses).flatMap((p) => (p.journalDate === date && p.feeling ? p.feeling : []));

type Step = (data: Data) => Change[];

/** Reads last night's visitors, and answers what they ask: yes one time, no the next. */
function morning(data: Data, day: number, at: Ms): Step[] {
  const here = visitorsHere(data, journalDateFor(at));
  return [
    (d) =>
      markVisitSeen(
        d,
        here.map((v) => v.id),
        at,
      ),
    ...here.map((visit) => (d: Data) => {
      const offer = openOffer(d, visit);
      if (!offer) return [];
      const yes = offer.answers.find((a) => a !== "decline");
      const says = yes && day % 2 === 0 ? yes : "decline";
      return respondToOffer(d, visit.id, says, at, thankYouNote(visit.visitorId, offer.thingId));
    }),
    (d) => (day === 13 ? plantFlowers(d, "bluebells", at) : []),
  ];
}

/** Rooms, safety, the notebook and the monthly check. */
function around(
  day: number,
  rooms: Record<RoomName, string>,
  at: (hour: number, minute?: number) => Ms,
): Step[] {
  const step = (room: RoomName, id: string, text: string, from: number, done?: number): Step => {
    const input = { id: `example-${id}`, text, safety: id === "path" };
    return (d) =>
      day === from
        ? addStep(d, rooms[room], input, at(12, 10))
        : day === done
          ? toggleStep(d, rooms[room], input.id, at(12, 10))
          : [];
  };
  const on = (when: number, write: Step): Step => {
    return (d) => (day === when ? write(d) : []);
  };
  const check: Record<"space" | "lettingGo" | "bringingIn" | "distress" | "life", 0 | 1 | 2 | 3> = {
    space: 3,
    lettingGo: 3,
    bringingIn: 2,
    distress: 1,
    life: 2,
  };
  return [
    on(2, (d) =>
      addRoom(
        d,
        { id: rooms.living, kind: "living", name: "Living room", purpose: "Sit with a friend" },
        at(12),
      ),
    ),
    on(5, (d) =>
      addRoom(
        d,
        { id: rooms.bedroom, kind: "bedroom", name: "Bedroom", purpose: "Sleep in my own bed" },
        at(12),
      ),
    ),
    ...RATED.map(({ day: when, room, use, note }) =>
      on(when, (d) => rateRoom(d, rooms[room], use, note, at(12, 5))),
    ),
    step("kitchen", "path", "Clear the way to the back door", 1, 4),
    step("kitchen", "counter", "One arm’s length of counter by the stove", 2, 8),
    step("kitchen", "table", "Half of the table, for two plates", 9),
    step("living", "sofa", "Both seats of the sofa", 3, 18),
    step("living", "lamp", "Find the lamp a home, or let it go", 12),
    step("bedroom", "chair", "A place for clean laundry", 13),
    ...SAFETY.map(([item, answer], i) => on(7, (d) => answerSafety(d, item, answer, at(13, i)))),
    on(10, (d) => answerSafety(d, "alarms", "ok", at(13))),
    on(8, (d) => saveCheckIn(d, { answers: check, note: "" }, at(13, 30))),
    on(9, (d) =>
      addOwnWords(
        d,
        {
          id: "example-reframe",
          kind: "reframe",
          text: "Someone can use it sooner than I will.",
          belief: "responsibility",
        },
        at(14),
      ),
    ),
    on(11, (d) =>
      addMemory(
        d,
        {
          id: "example-coat",
          item: "Mom’s gray coat",
          sentence: "She kept peppermints in the left pocket.",
        },
        at(17, 10),
      ),
    ),
    on(18, (d) =>
      addOwnWords(
        d,
        { id: "example-rule", kind: "rule", text: "Nothing comes home the day I first see it." },
        at(14),
      ),
    ),
  ];
}
