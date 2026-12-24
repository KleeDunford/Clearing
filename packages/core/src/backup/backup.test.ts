import { applyChanges, emptyData, patchMain, put, SCHEMA_VERSION, settingsOf } from "../data";
import type { Change, Collections, Data, LedgerEntry, PauseRecord, Reflection } from "../types";
import { exportData, importChanges, needsCopy, parseBackup, readRecord } from ".";
import type { Migrations } from ".";
import { optional } from "./shapes";

const NOW = 1_800_000_000_000;
const stamp = (id: string, at: number) => ({ id, createdAt: at, updatedAt: at });

const reflection = (date: string, at: number, learned = "", createdAt = at): Reflection => ({
  ...stamp(date, at),
  createdAt,
  cameIn: [{ id: "c1", what: "A lamp", route: "free", pauseId: null }],
  wentOut: [],
  pauseIds: [],
  sortIds: [],
  urgesRidden: 1,
  feelings: ["tired"],
  beliefs: [],
  reframe: "",
  learned,
  dayRating: 3,
});
const seeds = (id: string, amount: number, at = 5): LedgerEntry => ({
  ...stamp(id, at),
  kind: "journal",
  amount,
  journalDate: "2027-01-05",
});
const pause = (id: string): PauseRecord => ({
  ...stamp(id, 5),
  journalDate: "2027-01-05",
  item: "Lamp",
  photoId: "photo-1",
  place: "shop",
  route: "bought",
  price: 4.5,
  answers: { alreadyHave: "yes" },
  homeSpot: "",
  verdict: null,
  verdictChanged: false,
  beliefs: ["memory"],
  feeling: null,
  reframesSeen: [],
  reframeHelped: null,
  urgeBefore: 7,
  urgeAfter: null,
  messageToSelf: "",
  outcome: "left",
  waitUntil: null,
  waitResult: null,
  practiceTrip: false,
});

const start = emptyData();
const mine: Data = applyChanges(start, [
  patchMain(start, "profile", { why: "Have my sister to stay" }, 10),
  patchMain(start, "settings", { discreet: true }, 10),
  patchMain(start, "glade", { areas: ["glade", "pond"], salt: "old" }, 10),
  put("reflections", reflection("2027-01-05", 10, "It passed")),
  put("ledger", seeds("jg:2027-01-05", 10)),
  put("pauses", pause("p1")),
]);
const file = (data = mine) => JSON.stringify(exportData(data, NOW, "0.1.0"));
const opened = (text: string) => {
  const parsed = parseBackup(text);
  if (!parsed.ok) throw new Error(parsed.problem);
  return parsed;
};

test("a backup brings everything to an empty device", () => {
  const { backup, dropped } = opened(file());
  expect(dropped).toBe(0);
  expect(backup).toMatchObject({ exportedAt: NOW, appVersion: "0.1.0", photosIncluded: false });
  const there = applyChanges(emptyData(), importChanges(emptyData(), backup, NOW));
  expect(there).toEqual({
    ...mine,
    settings: { main: expect.objectContaining({ discreet: true }) },
  });
});

test("of the settings, the ones about the person come along and the phone's own stay out", () => {
  const { reminder } = mine.settings.main!;
  const large = applyChanges(mine, [
    patchMain(
      mine,
      "settings",
      {
        textSize: "larger",
        shortLookBack: true,
        backedUpAt: 7,
        reminder: { ...reminder, on: true },
      },
      20,
    ),
  ]);
  const { backup } = opened(file(large));
  expect(backup.settings).toEqual({
    textSize: "larger",
    shortLookBack: true,
    discreet: true,
    theme: "system",
    reduceMotion: false,
  });
  const settingsAfter = (here: Data) =>
    settingsOf(applyChanges(here, importChanges(here, backup, NOW)));
  const there = settingsAfter(emptyData());
  expect(there).toMatchObject({ textSize: "larger", shortLookBack: true, discreet: true });
  expect(there.reminder.on).toBe(false);
  expect(there.backedUpAt).toBeUndefined();
  // What they have chosen on this phone already stays.
  const chosen = applyChanges(emptyData(), [
    patchMain(emptyData(), "settings", { textSize: "large" }, 5),
  ]);
  expect(settingsAfter(chosen)).toMatchObject({ textSize: "large", discreet: true });

  // An older file has none, and odd ones are left out without losing the rest.
  const { settings: _settings, ...older } = JSON.parse(file()) as { settings: unknown };
  expect(opened(JSON.stringify(older)).backup.settings).toBeUndefined();
  const odd = opened(JSON.stringify({ ...older, settings: { textSize: "constructor" } }));
  expect(odd.backup.settings).toBeUndefined();
  expect(odd.dropped).toBe(0);
});

test("bringing in the same file again changes nothing", () => {
  expect(importChanges(mine, opened(file()).backup, NOW)).toEqual([]);
  expect(opened(`\uFEFF${file()}`).dropped).toBe(0); // Saved again by a text editor.
});

test("the newer version of a record wins, and nothing is deleted", () => {
  const here = applyChanges(mine, [
    put("reflections", reflection("2027-01-05", 50, "Edited since", 10)),
    put("reflections", reflection("2027-01-06", 50)),
  ]);
  expect(importChanges(here, opened(file()).backup, NOW)).toEqual([]);
  const older = applyChanges(emptyData(), [
    put("reflections", { ...reflection("2027-01-05", 3), createdAt: 10, learned: "It hurt" }),
  ]);
  const after = applyChanges(older, importChanges(older, opened(file()).backup, NOW));
  expect(after.reflections["2027-01-05"]!.learned).toBe("It passed");
});

test("an evening written on two phones keeps what was written on both", () => {
  // The new phone was tried out with tonight's look-back before the backup came in.
  const quiet = { ...reflection("2027-01-05", 50), cameIn: [], feelings: [], dayRating: null };
  const tried = applyChanges(emptyData(), [put("reflections", quiet)]);
  const { backup } = opened(file());
  const after = applyChanges(tried, importChanges(tried, backup, NOW));
  expect(after.reflections["2027-01-05"]).toMatchObject({
    learned: "It passed",
    cameIn: [{ what: "A lamp" }],
    dayRating: 3,
  });
  expect(importChanges(after, backup, NOW + 1)).toEqual([]);

  const both = applyChanges(emptyData(), [
    put("reflections", reflection("2027-01-05", 50, "Slept badly")),
  ]);
  const joined = applyChanges(both, importChanges(both, backup, NOW));
  expect(joined.reflections["2027-01-05"]!.learned).toBe("It passed\nSlept badly");
  expect(importChanges(joined, backup, NOW + 1)).toEqual([]);
});

test("seeds are joined by id and never paid twice", () => {
  const here = applyChanges(emptyData(), [
    put("ledger", seeds("jg:2027-01-05", 10, 1)),
    put("ledger", seeds("jg:2027-01-06", 10)),
  ]);
  const after = applyChanges(here, importChanges(here, opened(file()).backup, NOW));
  expect(Object.keys(after.ledger).sort()).toEqual(["jg:2027-01-05", "jg:2027-01-06"]);
  expect(after.ledger["jg:2027-01-05"]!.createdAt).toBe(1);
});

test("a fresh start on a new phone doesn't hide what was reached on the old one", () => {
  const fresh = applyChanges(emptyData(), [
    patchMain(emptyData(), "profile", { values: ["cook"], onrampDoneAt: 900 }, 900),
    patchMain(emptyData(), "glade", { salt: "new" }, 900),
  ]);
  const after = applyChanges(fresh, importChanges(fresh, opened(file()).backup, NOW));
  expect(after.glade.main).toMatchObject({ areas: ["glade", "pond"], salt: "old" });
  expect(after.profile.main).toMatchObject({ why: "Have my sister to stay", values: ["cook"] });
  expect(importChanges(after, opened(file()).backup, NOW)).toEqual([]);
});

test("a file from a clock in the future can't outrank what is written later", () => {
  const { backup } = opened(
    file(applyChanges(mine, [put("reflections", reflection("2027-01-05", NOW * 2, "Future"))])),
  );
  const [change] = importChanges(emptyData(), backup, NOW).filter(
    (c) => c.collection === "reflections",
  );
  expect(change!.value!.updatedAt).toBe(NOW);

  // The same file again, after an edit here: both are kept, and a third time changes nothing.
  const here = applyChanges(emptyData(), [
    change!,
    put("reflections", reflection("2027-01-05", NOW + 10, "Written since")),
  ]);
  const after = applyChanges(here, importChanges(here, backup, NOW + 20));
  expect(after.reflections["2027-01-05"]!.learned).toBe("Future\nWritten since");
  expect(importChanges(after, backup, NOW + 30)).toEqual([]);
});

test("a very long evening is in the backup too", () => {
  const long = "It was a long day. ".repeat(4000);
  const data = applyChanges(mine, [put("reflections", reflection("2027-01-05", 20, long))]);
  const { backup, dropped } = opened(file(data));
  expect(dropped).toBe(0);
  expect(backup.records.reflections![0]!.learned).toBe(long);
});

test("a wrong, newer or cut-off file is told apart", () => {
  const problem = (text: string) => {
    const parsed = parseBackup(text);
    return parsed.ok ? "none" : parsed.problem;
  };
  for (const text of ["", "hello", "null", "[]", "7", '{"a":1}'])
    expect(problem(text)).toBe("notClearing");
  expect(problem(file().slice(0, -40))).toBe("damaged");
  expect(problem(JSON.stringify({ ...JSON.parse(file()), records: null }))).toBe("damaged");
  expect(problem(JSON.stringify({ ...JSON.parse(file()), records: { rooms: [1, 2] } }))).toBe(
    "damaged",
  );
  expect(problem(JSON.stringify({ ...JSON.parse(file()), schema: SCHEMA_VERSION + 1 }))).toBe(
    "newerVersion",
  );
  // A version far below 1 would mean a billion upgrade steps, and a wild date breaks formatting.
  for (const odd of [{ schema: -1e9 }, { schema: 0 }, { exportedAt: 1e300 }, { exportedAt: "x" }])
    expect(problem(JSON.stringify({ ...JSON.parse(file()), ...odd }))).toBe("damaged");
});

test("records that could crash the app are left out and counted; the rest come in", () => {
  const good = pause("ok");
  const deep = JSON.parse(`${"[".repeat(1000)}${"]".repeat(1000)}`);
  const bad: unknown[] = [
    null,
    "text",
    { ...good, id: "" },
    { ...good, id: "__proto__" },
    { ...good, id: "constructor" },
    { ...good, item: undefined },
    { ...good, item: { toString: 1 } },
    { ...good, journalDate: "2027-02-31" },
    { ...good, id: "a\u0000b" },
    { ...good, createdAt: 1e300 },
    { ...good, updatedAt: 5.5 },
    { ...good, place: "constructor" },
    { ...good, beliefs: "memory" },
    { ...good, answers: { alreadyHave: "perhaps" } },
    { ...good, urgeBefore: 11 },
    { ...good, extra: deep },
    { ...good, reframeHelped: "constructor" },
  ];
  const raw = JSON.stringify({
    ...JSON.parse(file(emptyData())),
    records: { pauses: [...bad, good], settings: [{ id: "main" }], nonsense: [{}], rooms: 4 },
  });
  const { backup, dropped } = opened(raw);
  expect(backup.records.pauses).toEqual([good]);
  expect(dropped).toBe(bad.length + 3);
  expect(importChanges(emptyData(), backup, NOW)).toHaveLength(1);
});

test("a single record needs its own id, and the glade its number of spots", () => {
  expect(readRecord("settings", mine.settings.main, 1)).toEqual(mine.settings.main);
  expect(readRecord("settings", { ...mine.settings.main, reminder: null }, 1)).toBeNull();
  const glade = mine.glade.main!;
  expect(readRecord("glade", glade, 1)).toEqual(glade);
  expect(readRecord("glade", { ...glade, id: "other" }, 1)).toBeNull();
  expect(readRecord("glade", { ...glade, spots: [...glade.spots, null] }, 1)).toBeNull();
});

test("a field that may be missing is checked when it is there", () => {
  const line = optional((v) => typeof v === "number");
  expect([line(undefined), line(3), line("3"), line(null)]).toEqual([true, true, false, false]);
});

test("a field a newer app added is kept, not stripped", () => {
  const { backup } = opened(
    JSON.stringify({
      ...JSON.parse(file(emptyData())),
      records: { pauses: [{ ...pause("p"), colour: "blue" }] },
    }),
  );
  expect(backup.records.pauses![0]).toHaveProperty("colour", "blue");
});

test("how a migration works: one step per version, in order", () => {
  // Suppose version 1 called a memory's sentence "words", and version 2 had no item.
  const migrations: Migrations = {
    1: (collection, record) => {
      if (collection !== "memories") return record;
      const { words, ...rest } = record as { words: string };
      return { ...rest, sentence: words };
    },
    2: (collection, record) =>
      collection === "memories" ? { ...(record as object), item: "" } : record,
  };
  const old = {
    ...stamp("m", 1),
    journalDate: "2027-01-05",
    photoId: null,
    words: "Gran's kitchen",
  };
  expect(readRecord("memories", old, 1, migrations, 3)).toMatchObject({
    sentence: "Gran's kitchen",
    item: "",
  });
  expect(readRecord("memories", old, 1)).toBeNull();
  expect(readRecord("rooms", null, 1, { 1: () => JSON.parse("{") }, 2)).toBeNull();
});

test("a copy is needed once there is something to lose, and again when it is old", () => {
  const at = (day: string) => new Date(`${day}T10:00:00`).getTime();
  const began = patchMain(emptyData(), "profile", { onrampDoneAt: at("2027-01-01") }, 1);
  const wrote = (day: string) =>
    put("ownWords", { id: day, updatedAt: at(day) } as Collections["ownWords"]);
  const on = (day: string, ...changes: Change[]) =>
    needsCopy(applyChanges(emptyData(), [began, ...changes]), at(day), { browser: true });
  expect(on("2027-03-01")).toBeNull();
  expect(on("2027-01-14", wrote("2027-01-05"))).toBeNull();
  expect(on("2027-01-15", wrote("2027-01-05"))).toBe("monthly");
  const copied = patchMain(emptyData(), "settings", { backedUpAt: at("2027-01-20") }, 1);
  expect(on("2027-03-01", copied, wrote("2027-02-20"))).toBeNull();
  expect(on("2027-03-21", copied, wrote("2027-02-20"))).toBe("monthly");
  // Nothing has been written since.
  expect(on("2027-05-01", copied, wrote("2027-01-05"))).toBeNull();
  // Back after some days away, which a browser may not wait for.
  const early = applyChanges(emptyData(), [began, wrote("2027-01-05")]);
  const back = { lastHere: "2027-01-05" };
  expect(needsCopy(early, at("2027-01-10"), { ...back, browser: true })).toBe("afterGap");
  expect(needsCopy(early, at("2027-01-10"), back)).toBeNull();
});
