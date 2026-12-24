/**
 * Every sentence on the page of patterns stands over its own numbers. This lives through many
 * made-up lives, reads the page every few days as they would, and holds each sentence against the
 * numbers drawn under it, and those against the notes themselves.
 */
import {
  addDays,
  addRoom,
  applyChanges,
  dayPartFor,
  emptyData,
  findings,
  headline,
  list,
  noteWorthKnowing,
  put,
  rateRoom,
  rememberPatterns,
  worthKnowing,
} from "@clearing/core";
import type {
  Data,
  DateKey,
  Feeling,
  Finding,
  PauseRecord,
  Place,
  Reflection,
  RoomUse,
  SortSession,
} from "@clearing/core";
import { patternWords as words, ruleIdeas } from ".";

const START = "2027-01-04";
const DAYS = 150;
const LIVES = 40;
const EVERY = 6;

/** The same chances every time, without a clock or a die. */
const mix = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const at = (date: DateKey, hour: number) => new Date(`${date}T00:00:00`).getTime() + hour * 3.6e6;

const PLACES: Place[] = ["online", "shop", "curbside", "thrift", "other"];
const HOURS = [8, 12, 15, 19, 22.5, 25];
const FEELINGS: Feeling[] = ["lonely", "tired", "calm", "proud", "sad"];
const ROOMS = { r1: "Kitchen", r2: "Living room", r3: "Mom’s room" };

/** One day in a life. What somebody leans to changes halfway, so that patterns come and go. */
function dayOf(data: Data, life: number, day: number): Data {
  let n = 0;
  const die = () => mix(life * 1009 + day * 31 + n++ * 7);
  const lean = Math.floor(mix(life * 77 + (day < DAYS / 2 ? 1 : 2)) * 60);
  const one = <T>(from: readonly T[]): T =>
    die() < 0.45 ? from[lean % from.length]! : from[Math.floor(die() * from.length)]!;
  const date = addDays(START, day);
  const commit = (changes: ReturnType<typeof put>[]) => (data = applyChanges(data, changes));

  const tempted = die() < (day % 7 === lean % 7 ? 0.7 : 0.25);
  if (tempted) {
    const createdAt = at(date, one(HOURS));
    const pause: Partial<PauseRecord> = {
      ...{ id: `p${day}`, createdAt, updatedAt: createdAt, journalDate: date, item: "Lamp" },
      ...{ place: one(PLACES), placeSkipped: die() < 0.15, practiceTrip: die() < 0.1 },
      ...{ beliefs: die() < 0.6 ? [one(["memory", "control", "deal"] as const)] : [] },
      ...{ feeling: null, verdict: null, outcome: "left" },
    };
    commit([put("pauses", pause as PauseRecord)]);
  }
  if (die() < 0.6) {
    const day: Partial<Reflection> = {
      ...{ id: date, createdAt: at(date, 21), updatedAt: at(date, 21), cameIn: [], wentOut: [] },
      ...{ pauseIds: [], sortIds: [], urgesRidden: die() < 0.2 ? 1 : 0, beliefs: [] },
      feelings:
        die() < 0.7 ? [tempted === lean % 2 > 0 && die() < 0.8 ? "lonely" : one(FEELINGS)] : [],
    };
    commit([put("reflections", day as Reflection)]);
  }
  if (die() < 0.25) {
    const rate = (most: number) => Math.floor(die() * most) as SortSession["end"];
    const peak = die() < 0.15 ? null : rate(11);
    const sort: Partial<SortSession> = {
      ...{ id: `s${day}`, createdAt: at(date, 16), updatedAt: at(date, 16), journalDate: date },
      ...{ area: "Shelf", beliefs: [], reframeHelped: null, letGoPlan: null },
      ...{ predicted: die() < 0.15 ? null : life % 5 ? rate(11) : peak, peak },
      end: peak === null || die() < 0.15 ? null : rate(peak + 1),
    };
    commit([put("sorts", sort as SortSession)]);
  }
  if (die() < 0.12) {
    const room = one(Object.keys(ROOMS));
    commit(rateRoom(data, room, (1 + Math.floor(die() * 5)) as RoomUse, "", at(date, 17)));
  }
  return data;
}

const rowsOf = (f: Finding) =>
  "counts" in f ? (f.counts as { key: unknown; count: number }[]) : [];
const topOf = (f: Finding) => {
  const rows = [...rowsOf(f)].sort((a, b) => b.count - a.count);
  const most = rows.filter((r) => r.count === rows[0]!.count);
  return most.length === 1 ? most[0]!.key : null;
};

/** What is wrong with it, or nothing. */
function wrong(f: Finding, data: Data, today: DateKey): string | null {
  const said = words.headline(f, { rooms: data.rooms, thought: "It can wait." });
  const no = (why: string) => `${said} ${why}`;
  const since = addDays(today, -89);
  switch (f.code) {
    case "easier":
    case "harder":
    case "asGuessed":
    case "bothWays":
    case "eased": {
      const sorts = list(data, "sorts").filter((s) => s.peak !== null);
      const last = sorts.slice(-f.sessions.length).map((s) => s.id);
      const same = last.join() === f.sessions.map((s) => s.id).join();
      const someLeftOut = /you made a guess and|and how it was at the end/.test(said);
      if (same === someLeftOut) return no("doesn’t say which times");
      const fits = f.sessions.map((s) =>
        "guess" in s ? Math.sign(s.guess - s.peak) : Math.sign(s.peak - s.end),
      );
      const n = (sign: number) => fits.filter((x) => x === sign).length;
      const [, some, of] = /(\d+) of the last (\d+) times/.exec(said) ?? [];
      const all = /^(?:The|Of the) last (\d+) times/.exec(said)?.[1];
      if (Number(of ?? all) !== f.sessions.length) return no("has another number of times");
      const right = { easier: n(1), eased: n(1), harder: n(-1), asGuessed: n(0), bothWays: n(1) };
      if (some && Number(some) !== right[f.code]) return no("counts wrong");
      if (
        !some &&
        f.code !== "bothWays" &&
        right[f.code] !== (/hadn’t/.test(said) ? 0 : fits.length)
      )
        return no("isn’t true of all of them");
      if (f.code === "bothWays")
        return said.includes(`${n(1)} time`) && n(1) === n(-1) ? null : no("counts wrong");
      return null;
    }
    case "place":
    case "weekday":
    case "dayPart":
    case "belief": {
      const named = f.code === "place" ? f.place : f.code === "belief" ? f.belief : null;
      const key = named ?? (f.code === "weekday" ? f.weekday : f.code === "dayPart" && f.dayPart);
      if (topOf(f) !== key) return no("isn’t the longest row");
      if (f.code !== "place" && f.code !== "dayPart") return null;
      const days = list(data, "pauses")
        .filter((p) => !p.practiceTrip && p.journalDate >= since)
        .filter(
          (p) =>
            (f.code === "place" ? !p.placeSkipped && p.place : dayPartFor(p.createdAt)) === key,
        )
        .map((p) => p.journalDate);
      const count = rowsOf(f).find((r) => r.key === key)!.count;
      return new Set(days).size === count ? null : no("isn’t what the notes say");
    }
    case "noLonger":
      return topOf(f) === null || topOf(f) === "other" ? null : no("has a longest row");
    case "feeling": {
      const by = f.those.days / f.those.of - f.others.days / f.others.of;
      const word = Math.abs(by) <= 0.05 ? "about as often" : by > 0 ? "more often" : "less often";
      return said.includes(word) ? null : no("isn’t what the two rows say");
    }
    case "rooms": {
      const parts = said.split(/\.\s*/).filter(Boolean);
      for (const { roomId, from, to } of f.rooms) {
        const use = list(data, "roomRatings").filter((r) => r.roomId === roomId);
        if (use[0]!.use !== from || use.at(-1)!.use !== to) return no("isn’t what they said");
        const name =
          roomId === "r3" ? "Mom’s room" : `the ${data.rooms[roomId]!.name.toLowerCase()}`;
        const part = parts.filter((p) => p.toLowerCase().includes(name.toLowerCase()));
        const word = to > from ? /works? better/ : to < from ? /harder to use/ : /the same/;
        if (part.length !== 1 || !word.test(part[0]!)) return no(`is wrong about ${name}`);
      }
      return null;
    }
    default:
      return null;
  }
}

test("in many made-up lives, no sentence says something else than the numbers under it", () => {
  const wrongs: string[] = [];
  const met = new Set<string>();
  for (let life = 0; life < LIVES; life++) {
    let data = emptyData();
    for (const [id, name] of Object.entries(ROOMS)) {
      const kind = ({ r1: "kitchen", r2: "living", r3: "bedroom" } as const)[id as "r1"];
      data = applyChanges(data, addRoom(data, { id, name, kind, purpose: "" }, at(START, 9)));
    }
    for (let day = 0; day < DAYS; day++) {
      data = dayOf(data, life, day);
      if (day % EVERY) continue;
      const today = addDays(START, day);
      for (const f of [...findings(data, today), ...headline(data, today)]) {
        met.add(f.code === "feeling" ? `feeling ${f.compared}` : f.code);
        const what = wrong(f, data, today);
        if (what) wrongs.push(`life ${life}, day ${day}: ${what}`);
      }
      data = applyChanges(data, rememberPatterns(data, findings(data, today), at(today, 20)));
    }
  }
  expect(wrongs.slice(0, 8)).toEqual([]);
  // And the lives were full enough to meet every kind.
  expect([...met].sort()).toEqual(
    [
      ...["asGuessed", "belief", "bothWays", "dayPart", "eased", "easier", "feeling less"],
      ...["feeling more", "feeling same", "harder", "noLonger", "place", "rooms", "weekday"],
    ].sort(),
  );
});

test("Today is told of each pattern on one day, and never again", () => {
  let told = 0;
  for (let life = 0; life < LIVES; life++) {
    let data = emptyData();
    const days = new Map<string, number>();
    for (let day = 0; day < DAYS; day++) {
      data = dayOf(data, life, day);
      const today = addDays(START, day);
      const worth = worthKnowing(data, today, ruleIdeas);
      if (!worth) continue;
      told++;
      for (const f of worth) {
        expect(wrong(f, data, today)).toBeNull();
        days.set(f.code, (days.get(f.code) ?? 0) + 1);
      }
      expect(words.worth.says(worth)).toMatch(/^Things have tempted you .*\.$/);
      expect(words.worth.rule(worth)).toMatch(/\.$/);
      data = applyChanges(data, noteWorthKnowing(data, worth, at(today, 9)));
      // Until the day is over it stays.
      expect(worthKnowing(data, today, ruleIdeas)).toEqual(worth);
    }
    expect([...days.values()].filter((n) => n > 1)).toEqual([]);
  }
  expect(told).toBeGreaterThan(LIVES / 2);
});
