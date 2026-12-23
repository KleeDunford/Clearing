import { patchMain, put } from "@clearing/core";
import type { Memory } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { loadAll, saveChanges } from "./storage";
import { createStore } from "./store";

const META = "clearing/meta";
const at = (id: string) => `clearing/r/memories/${id}`;
const stamps = { createdAt: 1, updatedAt: 1, journalDate: "2027-01-05" };
const memory = (id: string, patch: Partial<Memory> = {}): Memory => ({
  ...stamps,
  id,
  item: "",
  sentence: "Gran's kitchen",
  photoId: null,
  ...patch,
});
/** The same as an older version would have kept it, when it said `words`. */
const older = ({ sentence, ...rest }: Memory) => ({ ...rest, words: sentence });
const keep = (id: string, value: unknown) => AsyncStorage.setItem(at(id), JSON.stringify(value));
const kept = async (key: string) => JSON.parse((await AsyncStorage.getItem(key)) ?? "null");

beforeEach(() => AsyncStorage.clear());

/** Version 2 says `sentence`. A record that does already is left as it is. */
const steps = {
  1: (collection: string, record: unknown) => {
    if (collection !== "memories") return record;
    const { words, ...rest } = record as Record<string, unknown>;
    return words === undefined ? record : { ...rest, sentence: words };
  },
};

test("records an older version wrote are brought up to date as they load, and saved", async () => {
  await AsyncStorage.setItem(META, JSON.stringify({ schema: 1 }));
  await keep("a", older(memory("a")));
  // Moved over before the battery ran out.
  await keep("b", memory("b"));

  const { data } = await loadAll(steps, 2);
  expect(data.memories).toEqual({ a: memory("a"), b: memory("b") });
  expect(await kept(at("a"))).toEqual(memory("a"));
  expect(await kept(META)).toEqual({ schema: 2 });
  // Up to date now, so no step is taken again.
  const never = { 1: () => ({ id: "wrong" }) };
  expect((await loadAll(never, 2)).data).toEqual(data);
});

test("a new device starts at today's version, and a newer version's mark is left alone", async () => {
  await loadAll(steps, 2);
  expect(await kept(META)).toEqual({ schema: 2 });
  await loadAll({}, 1);
  expect(await kept(META)).toEqual({ schema: 2 });
});

test("one record that can't be read waits for a better step, and the others move on", async () => {
  await AsyncStorage.setItem(META, JSON.stringify({ schema: 1 }));
  await keep("a", older(memory("a")));
  await keep("b", { ...older(memory("b")), words: ["Gran's", "kitchen"] });
  await keep("c", older(memory("c", { photoId: 7 as never })));
  expect((await loadAll(steps, 2)).data.memories).toEqual({ a: memory("a") });

  // Two versions on. A step made for version 1 never sees what version 2 wrote.
  await saveChanges([put("memories", memory("new")), put("memories", memory("c"))]);
  const seen: string[] = [];
  const better = {
    1: (_: string, record: unknown) => {
      const { words, ...rest } = record as { id: string; words?: string | string[] };
      seen.push(rest.id);
      return { ...rest, sentence: [words].flat().join(" ") };
    },
    2: (_: string, record: unknown) => record,
  };
  const { data } = await loadAll(better, 3);
  expect(seen).toEqual(["b"]);
  expect(data.memories).toEqual({
    a: memory("a"),
    b: memory("b"),
    c: memory("c"),
    new: memory("new"),
  });
  expect(await kept(META)).toEqual({ schema: 3 });
});

test("a step that couldn't be saved is taken again, whatever is saved in between", async () => {
  await AsyncStorage.setItem(META, JSON.stringify({ schema: 1 }));
  await keep("a", older(memory("a")));
  await AsyncStorage.setItem(at("b"), "{");
  jest.mocked(AsyncStorage).multiSet.mockRejectedValueOnce(new Error("no space left"));
  expect((await loadAll(steps, 2)).data.memories).toEqual({ a: memory("a") });
  // There is room again, and the broken one is replaced.
  await saveChanges([put("memories", memory("b"))]);
  expect((await loadAll(steps, 2)).data.memories).toEqual({ a: memory("a"), b: memory("b") });
});

test("a broken record is counted, kept, and put aside when another takes its place", async () => {
  await keep("good", memory("good"));
  await AsyncStorage.setItem(at("bad"), '{"id":"bad","wor');
  // These two would open, and then stop a screen from showing.
  await AsyncStorage.setItem("clearing/r/rooms/x", '{"id":"x","name":"Kitchen"}');
  await AsyncStorage.setItem("clearing/r/fromLater/x", '{"id":"x"}');
  const store = createStore();
  await store.load();
  expect(store.getState()).toMatchObject({ unreadable: 3, durable: true });
  expect(Object.keys(store.getData().memories)).toEqual(["good"]);

  // Something else changes: the broken one stays exactly where it is.
  await store.commit([put("memories", memory("other"))]);
  expect(await AsyncStorage.getItem(at("bad"))).toBe('{"id":"bad","wor');
  // An older copy of it comes back from a backup.
  await store.commit([put("memories", memory("bad"))]);
  expect(store.getState().unreadable).toBe(2);
  expect(await kept(at("bad"))).toEqual(memory("bad"));
  expect(await AsyncStorage.getItem("clearing/unread/memories/bad")).toBe('{"id":"bad","wor');

  await store.erase();
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
  expect(store.getState().unreadable).toBe(0);
});

test("saves the last of several changes to one record, and removes what is gone", async () => {
  await saveChanges([put("memories", memory("a")), put("memories", memory("a", { item: "Cup" }))]);
  expect(await kept(at("a"))).toMatchObject({ item: "Cup" });
  const { data } = await loadAll();
  await saveChanges([
    { collection: "memories", id: "a", value: null },
    patchMain(data, "settings", { discreet: true }, 1),
  ]);
  expect(await AsyncStorage.getItem(at("a"))).toBeNull();
  expect(await kept("clearing/r/settings/main")).toMatchObject({ discreet: true });
});
