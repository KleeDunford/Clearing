import { applyChanges, emptyData, gladeOf, patchMain, put, remove, SCHEMA_VERSION } from "../data";
import { draw, pick } from "../random";
import type { Change, Data, Glade, LedgerEntry, Reflection, Room } from "../types";
import {
  BATCH,
  newSyncState,
  NewerVersionError,
  nextBatch,
  noteCommit,
  recoverSync,
  runSync,
} from ".";
import type { SyncServer, SyncState } from ".";
import { combineRecords } from "./combine";
import { fakeServer } from "./fake-server";
import { PSQL, psqlServer } from "./psql-server";

const NOW = Date.parse("2027-01-05T20:00:00Z");
const DATES = ["2027-01-04", "2027-01-05"];

/** A phone: its own data, its own clock, and what it remembers about the account. */
class Device {
  data: Data = emptyData();
  state: SyncState = newSyncState();
  constructor(
    readonly name: string,
    public server: SyncServer,
    readonly clock: () => number,
  ) {}
  /** What the app does when the person changes something. */
  edit(...changes: Change[]) {
    this.data = applyChanges(this.data, changes);
    const step = noteCommit(this.state, changes, this.clock());
    this.state = step.state;
    this.data = applyChanges(this.data, step.changes);
  }
  sync = (server = this.server) =>
    runSync({
      server,
      getState: () => this.state,
      setState: (state) => void (this.state = state),
      getData: () => this.data,
      commit: async (changes) => void (this.data = applyChanges(this.data, changes)),
      save: async () => {},
    });
}

const reflectionOf = (data: Data, date: string, now: number): Reflection =>
  data.reflections[date] ?? {
    id: date,
    createdAt: now,
    updatedAt: now,
    cameIn: [],
    wentOut: [],
    pauseIds: [],
    sortIds: [],
    urgesRidden: 0,
    feelings: [],
    beliefs: [],
    reframe: "",
    learned: "",
    dayRating: null,
  };
const withItem = (data: Data, date: string, what: string, now: number): Change => {
  const r = reflectionOf(data, date, now);
  const item = { id: what, what, route: "free" as const, pauseId: null };
  return put("reflections", { ...r, updatedAt: now, cameIn: [...r.cameIn, item] });
};
const room = (id: string, name: string, now: number): Room => ({
  id,
  createdAt: now,
  updatedAt: now,
  name,
  kind: "kitchen",
  purpose: "",
  steps: [],
  order: 0,
  archived: false,
});
const seeds = (id: string, amount: number, now: number): LedgerEntry => ({
  id,
  createdAt: now,
  updatedAt: now,
  kind: amount < 0 ? "spend" : "journal",
  amount,
  journalDate: "2027-01-05",
});
const words = (data: Data, date: string) => data.reflections[date]?.cameIn.map((c) => c.what) ?? [];

const servers: [string, () => SyncServer][] = [["the test server", () => fakeServer(() => NOW)]];
if (PSQL) servers.push(["Postgres", psqlServer]);

describe.each(servers)("against %s", (_, newServer) => {
  let server: SyncServer;
  let phone: Device;
  let tablet: Device;
  beforeEach(() => {
    server = newServer();
    phone = new Device("phone", server, () => NOW);
    tablet = new Device("tablet", server, () => NOW + 1000);
  });

  test("what is written on one device appears on the other, and settings do not", async () => {
    phone.edit(
      put("rooms", room("r1", "Kitchen", NOW)),
      patchMain(phone.data, "settings", { discreet: true }, NOW),
    );
    await phone.sync();
    await tablet.sync();
    expect(tablet.data.rooms).toEqual(phone.data.rooms);
    expect(tablet.data.settings).toEqual({});
    tablet.edit(remove("rooms", "r1"));
    await tablet.sync();
    await phone.sync();
    expect(phone.data.rooms).toEqual({});
    expect(nextBatch(phone.state, phone.data).rows).toEqual([]);
  });

  test("two reflections about the same evening become one with everything in it", async () => {
    phone.edit(
      withItem(phone.data, "2027-01-05", "lamp", NOW),
      put("ledger", seeds("jg:2027-01-05", 10, NOW)),
    );
    tablet.edit(
      withItem(tablet.data, "2027-01-05", "chair", NOW + 5),
      put("ledger", seeds("jg:2027-01-05", 10, NOW + 5)),
    );
    await phone.sync();
    await tablet.sync();
    await phone.sync();
    expect(words(phone.data, "2027-01-05").sort()).toEqual(["chair", "lamp"]);
    expect(phone.data).toEqual(tablet.data);
    expect(Object.values(phone.data.ledger)).toHaveLength(1);
  });

  test("an edit counts as newer even when this device's clock is years behind", async () => {
    const old = new Device("old", server, () => 1000);
    phone.edit(put("rooms", room("r1", "Kitchen", NOW)));
    await phone.sync();
    await old.sync();
    old.edit(put("rooms", { ...old.data.rooms.r1!, name: "Galley", updatedAt: old.clock() }));
    await old.sync();
    await phone.sync();
    expect(phone.data.rooms.r1!.name).toBe("Galley");
  });

  test("a clock years ahead can't lock the other device out", async () => {
    const early = new Device("early", server, () => NOW * 2);
    early.edit(put("rooms", room("r1", "Kitchen", early.clock())));
    await early.sync();
    expect(early.data.rooms.r1!.updatedAt).toBeLessThan(early.clock());
    expect(early.data.rooms.r1!.updatedAt).toBe(early.state.seen["rooms/r1"]);
    await phone.sync();
    phone.edit(put("rooms", { ...phone.data.rooms.r1!, name: "Galley", updatedAt: NOW }));
    await phone.sync();
    await early.sync();
    expect(early.data.rooms.r1!.name).toBe("Galley");
  });

  test("a lost reply is not mistaken for someone else's edit", async () => {
    const learn = (d: Device, learned: string) =>
      put("reflections", { ...reflectionOf(d.data, "2027-01-05", NOW), learned, updatedAt: NOW });
    phone.edit(withItem(phone.data, "2027-01-05", "lamp", NOW), learn(phone, "It pased"));
    const dropsReply = {
      ...server,
      push: async (rows: Parameters<SyncServer["push"]>[0]) => {
        await server.push(rows);
        throw new Error("offline");
      },
    };
    await expect(phone.sync(dropsReply)).rejects.toThrow("offline");
    phone.edit(learn(phone, "It passed"));
    await phone.sync();
    await tablet.sync();
    expect(tablet.data.reflections["2027-01-05"]!.learned).toBe("It passed");
  });

  test("text the database can't store is cleaned, and doesn't block the rest", async () => {
    const odd = "Half \ud83d an emoji, a \u0000 null, and a real \\ud83d slash 🪴";
    phone.edit(put("rooms", room("r1", odd, NOW)), put("rooms", room("r2", "Hall", NOW)));
    await phone.sync();
    await tablet.sync();
    expect(tablet.data.rooms.r1!.name).toBe("Half  an emoji, a  null, and a real \\ud83d slash 🪴");
    expect(tablet.data).toEqual(phone.data);
  });

  test("a record too long to store is set aside until it changes; the rest goes through", async () => {
    phone.edit(put("rooms", { ...room("r1", "Hall", NOW), purpose: "x".repeat(70_000) }));
    phone.edit(put("rooms", room("r2", "Kitchen", NOW)));
    await phone.sync();
    expect(Object.keys(phone.state.refused)).toEqual(["rooms/r1"]);
    await tablet.sync();
    expect(Object.keys(tablet.data.rooms)).toEqual(["r2"]);
    phone.edit(put("rooms", room("r1", "Hall", NOW + 9)));
    await phone.sync();
    expect(phone.state.refused).toEqual({});
    phone.edit(put("rooms", { ...room("r3", "Attic", NOW), purpose: "x".repeat(70_000) }));
    await phone.sync();
    phone.edit(remove("rooms", "r3"));
    expect(phone.state.refused).toEqual({});
  });

  test("more records than fit in one batch or one page", async () => {
    const many = Array.from({ length: 6 * BATCH + 7 }, (_, i) =>
      put("rooms", room(`r${i}`, "", NOW)),
    );
    phone.edit(...many);
    await phone.sync();
    // Up to date without reading its own writes back.
    expect(await server.pull(phone.state.cursor, 500)).toMatchObject({ rows: [] });
    await tablet.sync();
    expect(tablet.data).toEqual(phone.data);
  });

  /**
   * Devices with wrong clocks make random edits, in any order, with syncs that overlap and fail
   * half-way. Once the network is back, every device holds the same thing and nothing is lost.
   */
  const rounds = newServer === psqlServer ? 6 : 150;
  test.each(Array.from({ length: rounds }, (_, i) => i))(
    "random edits converge (%i)",
    async (seed) => {
      let n = 0;
      const roll = () => draw("sync", seed, n++);
      let time = NOW - 1e6;
      const skews = [0, -40 * 86_400_000, 400 * 86_400_000];
      // Each call waits its turn, picked at random, so syncs on different devices interleave.
      const turns: (() => void)[] = [];
      const flaky = (name: string): SyncServer => {
        const go = async <T>(call: () => Promise<T>): Promise<T> => {
          await new Promise<void>((resolve) => turns.push(resolve));
          const luck = roll();
          if (luck < 0.1) throw new Error(`${name} is offline`);
          const result = await call();
          if (luck < 0.2) throw new Error(`${name} lost the reply`);
          return result;
        };
        return {
          pull: (after, limit) => go(() => server.pull(after, limit)),
          push: (rows) => go(() => server.push(rows)),
        };
      };
      const devices = skews.map(
        (skew, i) => new Device(`d${i}`, flaky(`d${i}`), () => time + skew),
      );
      const written = new Map(DATES.map((d) => [d, new Set<string>()]));
      const lessons = new Set<string>();
      const paid = new Map<string, number>();

      const edit = (d: Device) => {
        const now = d.clock();
        const date = pick(DATES, seed, n++)!;
        const luck = roll();
        const id = `r${Math.floor(roll() * 3)}`;
        if (luck < 0.35) {
          const what = `${d.name}-${n}`;
          written.get(date)!.add(what);
          d.edit(withItem(d.data, date, what, now));
        } else if (luck < 0.45) {
          const r = reflectionOf(d.data, date, now);
          const learned = `${r.learned} <${n}>`.trim();
          lessons.add(`<${n}>`);
          d.edit(put("reflections", { ...r, learned, updatedAt: now }));
        } else if (luck < 0.6) {
          // Two devices may both pay for the same evening. It counts once.
          const entry = seeds(`jg:${date}`, 10, now);
          if (!d.data.ledger[entry.id]) d.edit(put("ledger", entry));
          paid.set(entry.id, 10);
        } else if (luck < 0.7) {
          const entry = seeds(`spend:${d.name}-${n}`, -2, now);
          d.edit(put("ledger", entry));
          paid.set(entry.id, -2);
        } else if (luck < 0.8) {
          const areas = [...new Set([...gladeOf(d.data).areas, `area-${id}`])];
          d.edit(patchMain(d.data, "glade", { areas }, now));
          written.set("areas", (written.get("areas") ?? new Set()).add(`area-${id}`));
        } else if (luck < 0.92) {
          d.edit(
            put("rooms", {
              ...(d.data.rooms[id] ?? room(id, "", now)),
              name: `${n}`,
              updatedAt: now,
            }),
          );
        } else if (d.data.rooms[id]) {
          d.edit(remove("rooms", id));
        }
      };

      const running = new Map<Device, Promise<void>>();
      const idle = async () => {
        for (let i = 0; i < 30; i++) await Promise.resolve();
      };
      for (let step = 0; step < 60; step++) {
        if (roll() < 0.15) time += 500; // Mostly, no time passes at all.
        const d = pick(devices, seed, n++)!;
        const luck = roll();
        if (luck < 0.45) edit(d);
        else if (luck < 0.6 && !running.has(d))
          running.set(
            d,
            d
              .sync()
              .catch(() => {})
              .finally(() => running.delete(d)),
          );
        else if (turns.length) turns.splice(Math.floor(roll() * turns.length), 1)[0]!();
        await idle();
      }
      while (running.size) {
        turns.splice(0).forEach((go) => go());
        await idle();
      }

      for (let i = 0; i < 2; i++) for (const d of devices) await d.sync(server);
      const [first, ...others] = devices.map((d) => d.data);
      for (const other of others) expect(other).toEqual(first);
      for (const d of devices) expect(nextBatch(d.state, d.data).rows).toEqual([]);
      for (const date of DATES)
        expect(words(first!, date).sort()).toEqual([...written.get(date)!].sort());
      for (const lesson of lessons)
        expect(DATES.map((d) => first!.reflections[d]?.learned).join()).toContain(lesson);
      expect(new Map(Object.values(first!.ledger).map((e) => [e.id, e.amount]))).toEqual(paid);
      expect(gladeOf(first!).areas).toEqual(
        expect.arrayContaining([...(written.get("areas") ?? [])]),
      );
    },
  );
});

/** A record written by an app that knows a kind of room this one doesn't. */
async function fromNewerApp(server: SyncServer, base: number | null, kind: string, id = "r1") {
  const updated_at = (base ?? NOW) + 1;
  const data = { ...room(id, "What they wrote", updated_at), kind };
  const row = { collection: "rooms", id, updated_at, deleted: false, base, schema: SCHEMA_VERSION };
  await server.push([{ ...row, data }]);
}

test("a record this app can't read is never written over, and is combined once it can", async () => {
  const server = fakeServer(() => NOW);
  const phone = new Device("phone", server, () => NOW);
  phone.edit(put("rooms", room("r1", "Kitchen", NOW)));
  await phone.sync();
  await fromNewerApp(server, NOW, "treehouse");
  await phone.sync(); // Read, but not understood. Nothing was changed here, so nothing waits.
  expect(phone.state.refused).toEqual({});
  phone.edit(put("rooms", { ...phone.data.rooms.r1!, purpose: "Cook", updatedAt: NOW + 9 }));
  await phone.sync();
  expect(server.rows.get("rooms/r1")!.data).toHaveProperty("name", "What they wrote");
  expect(Object.keys(phone.state.refused)).toEqual(["rooms/r1"]);

  // The app is updated, and now knows the word.
  (server.rows.get("rooms/r1")!.data as Room).kind = "office";
  phone.state = recoverSync(phone.state, phone.data);
  await phone.sync();
  expect(phone.data.rooms.r1).toMatchObject({ purpose: "Cook" });
  expect(phone.state).toMatchObject({ refused: {}, unread: false });
  expect(server.rows.get("rooms/r1")!.data).toEqual(phone.data.rooms.r1);
});

test("deleting a record this app can't read waits as well, instead of trying for ever", async () => {
  const server = fakeServer(() => NOW);
  const phone = new Device("phone", server, () => NOW);
  phone.edit(put("rooms", room("r1", "Kitchen", NOW)));
  await phone.sync();
  await fromNewerApp(server, NOW, "treehouse");
  phone.edit(remove("rooms", "r1"));
  await phone.sync();
  expect(server.rows.get("rooms/r1")!.deleted).toBe(false);
});

test("a step ticked on one device stays ticked when the room is changed on another", () => {
  const step = { id: "s1", text: "Clear the way to the door", safety: true, doneAt: null };
  const older = { ...room("r1", "Hall", NOW), steps: [{ ...step, doneAt: NOW }] };
  const newer = { ...room("r1", "Hall", NOW + 1), steps: [step, { ...step, id: "s2" }] };
  expect(combineRecords("rooms", newer, older).steps.map((s) => s.doneAt)).toEqual([NOW, null]);
});

test("the glade of a new phone takes in the old one's things, and one passed on stays gone", () => {
  const glade = (spots: (string | null)[], began: number, now: number) => {
    const { value } = patchMain(emptyData(), "glade", { spots }, now);
    return { ...(value as Glade), createdAt: began };
  };
  const old = glade(["basket", "kite", null, "teapot", null], 10, 20);
  const fresh = glade(["basket", null, null, null, null], 900, 900);
  const both = combineRecords("glade", fresh, old);
  expect(both.spots).toEqual(["basket", "kite", "teapot", null, null]);
  const passedOn = glade(["basket", null, "teapot", null, null], 10, 950);
  expect(combineRecords("glade", passedOn, both).spots).toEqual(passedOn.spots);
});

test("a record that vanished from the device comes back from the online copy", async () => {
  const phone = new Device(
    "phone",
    fakeServer(() => NOW),
    () => NOW,
  );
  phone.edit(put("rooms", room("r1", "Kitchen", NOW)), put("rooms", room("r2", "Hall", NOW)));
  phone.edit(remove("rooms", "r2"));
  await phone.sync();
  const before = phone.data;
  phone.data = emptyData(); // Not something the person did.
  phone.state = recoverSync(phone.state, phone.data);
  await phone.sync();
  expect(phone.data).toEqual(before);
});

test("rows with a newer shape stop the sync", async () => {
  const server = fakeServer(() => NOW);
  const row = { collection: "rooms", id: "r1", updated_at: 5, deleted: false, base: null };
  const phone = new Device("phone", server, () => NOW);
  await server.push([{ ...row, data: { id: "r1" }, schema: SCHEMA_VERSION + 1 }]);
  await expect(phone.sync()).rejects.toThrow(NewerVersionError);
});
