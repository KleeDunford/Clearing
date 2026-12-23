import { applyChanges, emptyData, patchMain, put, remove, settingsOf } from "@clearing/core";
import type { Memory, OwnWords } from "@clearing/core";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { loadAll, unreadCount } from "./storage";
import { createStore } from "./store";

const disk = jest.mocked(AsyncStorage);
const words = (id: string, text = id, updatedAt = 1): OwnWords => ({
  id,
  createdAt: 1,
  updatedAt,
  kind: "rule",
  text,
  belief: null,
});
const keyOf = (id: string) => `clearing/r/ownWords/${id}`;
const kept = async (id: string) => {
  const raw = await AsyncStorage.getItem(keyOf(id));
  return raw && (JSON.parse(raw) as OwnWords).text;
};
async function opened() {
  const store = createStore();
  await store.load();
  return store;
}
const texts = (store: { getData: () => ReturnType<typeof emptyData> }) =>
  Object.values(store.getData().ownWords).map((w) => w.text);
const full = () => Promise.reject(new Error("no space left"));

beforeEach(() => AsyncStorage.clear());
afterEach(() => jest.restoreAllMocks());

test("a phone with no room left still shows everything on it, and says what it can't save", async () => {
  await (await opened()).commit([put("ownWords", words("a", "One in, one out"))]);
  const set = disk.setItem.getMockImplementation()!;
  const multiSet = disk.multiSet.getMockImplementation()!;
  disk.setItem.mockImplementation(full);
  disk.multiSet.mockImplementation(full);
  const store = await opened();
  disk.setItem.mockImplementation(set);
  expect(store.getState()).toMatchObject({ ready: true, durable: true, unreadable: 0 });
  expect(texts(store)).toEqual(["One in, one out"]);

  await store.commit([put("ownWords", words("b"))]);
  expect(store.getState().saveFailed).toBe(true);
  await store.commit([put("ownWords", words("b", "later"))]);
  disk.multiSet.mockImplementation(multiSet);
  await store.retry();
  expect(store.getState().saveFailed).toBe(false);
  expect(await kept("b")).toBe("later");
});

test("a browser that keeps nothing says so", async () => {
  const keys = disk.getAllKeys.getMockImplementation()!;
  disk.getAllKeys.mockImplementation(full);
  expect((await opened()).getState()).toMatchObject({ ready: true, durable: false });
  disk.getAllKeys.mockImplementation(keys);

  const set = disk.setItem.getMockImplementation()!;
  disk.setItem.mockImplementation(full);
  expect((await opened()).getState().durable).toBe(false);
  disk.setItem.mockImplementation(set);
});

test("a record that can't be read is left alone, and doesn't take the others with it", async () => {
  const memory = { id: "m", createdAt: 1, updatedAt: 1, item: "Cup" } as Memory;
  const cutOff = JSON.stringify(words("cut")).slice(0, 30);
  await AsyncStorage.multiSet([
    [keyOf("a"), JSON.stringify(words("a"))],
    [keyOf("cut"), cutOff],
    ["clearing/r/memories/m", JSON.stringify(memory)], // Half its fields are gone.
    ["clearing/r/rooms/x", JSON.stringify({ ...words("y") })],
    ["clearing/r/settings/main", JSON.stringify({ id: "main", textSize: "large" })],
  ]);
  const store = await opened();
  expect(store.getState().unreadable).toBe(4);
  expect(store.getData()).toEqual(applyChanges(emptyData(), [put("ownWords", words("a"))]));
  expect(settingsOf(store.getData()).textSize).toBe("normal");
  expect(await AsyncStorage.getItem(keyOf("cut"))).toBe(cutOff);

  // Even when something new takes its place, what was there is still on the device.
  await store.commit([patchMain(store.getData(), "settings", { textSize: "larger" }, 5)]);
  const values = await AsyncStorage.multiGet([...(await AsyncStorage.getAllKeys())]);
  expect(values.map(([, raw]) => raw)).toContain('{"id":"main","textSize":"large"}');
  expect(settingsOf((await opened()).getData()).textSize).toBe("larger");
});

test("one value the phone can't fetch doesn't keep the app from opening", async () => {
  await (await opened()).commit([put("ownWords", words("a")), put("ownWords", words("b"))]);
  const get = disk.multiGet.getMockImplementation()!;
  disk.multiGet.mockImplementation((keys) =>
    keys.includes(keyOf("b")) ? Promise.reject(new Error("row too big")) : get(keys),
  );
  const store = await opened();
  expect(texts(store)).toEqual(["a"]);
  expect(store.getState()).toMatchObject({ ready: true, unreadable: 1 });

  disk.getItem.mockRejectedValueOnce(new Error("row too big"));
  await store.commit([put("ownWords", words("b", "again"))]);
  disk.multiGet.mockImplementation(get);
  expect(store.getState()).toMatchObject({ saveFailed: false, unreadable: 0 });
  expect(await kept("b")).toBe("again");
});

test("records from an older version are brought up to date, once, and never back down", async () => {
  await AsyncStorage.multiSet([
    ["clearing/meta", '{"schema":1}'],
    [keyOf("a"), JSON.stringify({ ...words("a"), text: undefined, words: "Gran's kitchen" })],
  ]);
  const steps = jest.fn((_: string, record: unknown) => {
    const { words: text, ...rest } = record as { words?: string };
    return text === undefined ? record : { ...rest, text };
  });
  // No room to save the new shape: it is shown, and tried again at the next start.
  const multiSet = disk.multiSet.getMockImplementation()!;
  disk.multiSet.mockImplementation(full);
  expect((await loadAll({ 1: steps }, 2)).data.ownWords.a!.text).toBe("Gran's kitchen");
  disk.multiSet.mockImplementation(multiSet);
  expect((await loadAll({ 1: steps }, 2)).data.ownWords.a!.text).toBe("Gran's kitchen");
  expect(await kept("a")).toBe("Gran's kitchen");

  steps.mockClear();
  await loadAll({ 1: steps }, 2);
  expect(unreadCount()).toBe(0);
  await loadAll(); // An older copy of the app, in a tab that was left open.
  await loadAll({ 1: steps }, 2);
  expect(steps).not.toHaveBeenCalled();
});

test("two quick changes to one record end up on the disk in order", async () => {
  const store = await opened();
  void store.commit([put("ownWords", words("a", "first"))]);
  void store.commit([put("ownWords", words("a", "second")), put("ownWords", words("b"))]);
  await store.commit([remove("ownWords", "b")]);
  expect(await kept("a")).toBe("second");
  expect(await kept("b")).toBeNull();
  expect(store.getData()).toEqual((await opened()).getData());
});

test("after erasing, nothing old comes back and nothing new is lost", async () => {
  const store = await opened();
  await store.commit([put("ownWords", words("old"))]);
  const multiSet = disk.multiSet.getMockImplementation()!;
  disk.multiSet.mockImplementationOnce(full);
  const failing = store.commit([put("ownWords", words("unsaved"))]);
  const erasing = store.erase();
  const next = store.commit([put("ownWords", words("new"))]);
  await Promise.all([failing, erasing, next]);
  disk.multiSet.mockImplementation(multiSet);
  await store.retry();
  expect(texts(store)).toEqual(["new"]);
  expect(texts(await opened())).toEqual(["new"]);
});

test("once another tab has erased everything, nothing that was on its way is saved", async () => {
  const store = await opened();
  void store.commit([put("ownWords", words("half-written"))]);
  store.stopSaving();
  await store.commit([put("ownWords", words("as the page closes"))]);
  expect(await kept("half-written")).toBeNull();
  expect(await kept("as the page closes")).toBeNull();
});

test("erasing that fails gives everything back, and what was written since", async () => {
  const store = await opened();
  await store.commit([put("ownWords", words("old"))]);
  disk.multiRemove.mockImplementationOnce(full);
  const erasing = store.erase();
  void store.commit([put("ownWords", words("new"))]);
  await expect(erasing).rejects.toThrow();
  expect(texts(store)).toEqual(["old", "new"]);
  await store.retry();
  expect(texts(await opened())).toEqual(["old", "new"]);
});

test("what another tab saves is seen here, and never undoes something newer", async () => {
  jest.replaceProperty(Platform, "OS", "web");
  let tell = (_: { key: string | null }) => {};
  const shared = new Map<string, string>();
  const window = {
    addEventListener: (_: string, listener: typeof tell) => (tell = listener),
    localStorage: { getItem: (key: string) => shared.get(key) ?? null },
  };
  jest.replaceProperty(globalThis, "window", window as never);
  const store = await opened();
  await store.commit([put("ownWords", words("a", "mine"))]);

  shared.set(keyOf("a"), JSON.stringify(words("a", "theirs", 2)));
  tell({ key: keyOf("a") });
  expect(texts(store)).toEqual(["theirs"]);
  shared.delete(keyOf("a"));
  tell({ key: keyOf("a") });
  expect(texts(store)).toEqual([]);

  shared.set(keyOf("a"), "{");
  for (const key of [keyOf("a"), "clearing/meta", "clearing/r/nonsense/1", null]) tell({ key });
  expect(texts(store)).toEqual([]);

  disk.multiSet.mockImplementationOnce(full);
  await store.commit([put("ownWords", words("a", "not saved yet", 9))]);
  shared.set(keyOf("a"), JSON.stringify(words("a", "theirs", 2)));
  tell({ key: keyOf("a") });
  expect(texts(store)).toEqual(["not saved yet"]);
});
