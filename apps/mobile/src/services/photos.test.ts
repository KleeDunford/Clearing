import {
  applyChanges,
  DAY_MS,
  DEFAULT_SETTINGS,
  emptyData,
  makeId,
  patchMain,
  put,
} from "@clearing/core";
import type { Memory } from "@clearing/core";
import * as ImagePicker from "expo-image-picker";
import { now } from "./clock";
import { deletePhoto, keepPhoto, photoIds, photoUri } from "./photo-files.web";
import { addPhoto, removeOrphans } from "./photos";

jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
const mockSave = jest.fn(async () => ({ uri: "blob:small", base64: "QUJD" }));
jest.mock("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg" },
  ImageManipulator: {
    manipulate: () => ({
      renderAsync: async () => ({ saveAsync: mockSave, release() {} }),
      release() {},
    }),
  },
}));
jest.mock("expo-crypto", () => ({ randomUUID: () => `${Math.random()}` }));
jest.mock("./photo-files", () => jest.requireActual("./photo-files.web"));

/** A browser's storage with room for so many characters. */
function browserWith(room: number) {
  const kept: Record<string, string> = {};
  const api = {
    getItem: (key: string) => kept[key] ?? null,
    setItem(key: string, value: string) {
      const used = Object.entries(kept).reduce((n, [k, v]) => n + (k === key ? 0 : v.length), 0);
      if (used + value.length > room) throw new Error("QuotaExceededError");
      kept[key] = value;
    },
    removeItem: (key: string) => void delete kept[key],
  };
  // Object.keys(localStorage) lists what is stored, not the methods.
  for (const [name, value] of Object.entries(api))
    Object.defineProperty(kept, name, { value, enumerable: false });
  Object.assign(globalThis, { localStorage: kept });
}

const picker = jest.mocked(ImagePicker);
const picked = { canceled: false, assets: [{ uri: "blob:big", width: 1, height: 1 }] } as const;

beforeEach(() => {
  jest.clearAllMocks();
  URL.revokeObjectURL = () => {};
  browserWith(1_000_000);
  picker.launchImageLibraryAsync.mockResolvedValue({ ...picked, assets: [...picked.assets] });
  picker.launchCameraAsync.mockResolvedValue({ ...picked, assets: [...picked.assets] });
});

test("a picked photo is kept and can be shown, and picking asks for no permission", async () => {
  const result = await addPhoto("library");
  expect(result.status).toBe("added");
  if (result.status === "added") expect(photoUri(result.id)).toBe("data:image/jpeg;base64,QUJD");
  expect(picker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
});

test("closing the picker is not a failure", async () => {
  picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
  expect(await addPhoto("library")).toEqual({ status: "cancelled" });
});

test("no camera permission: says so, offers the phone's settings, and never opens the camera", async () => {
  picker.requestCameraPermissionsAsync.mockResolvedValueOnce({ granted: false } as never);
  expect(await addPhoto("camera")).toEqual({
    status: "denied",
    openSettings: expect.any(Function),
  });
  expect(picker.launchCameraAsync).not.toHaveBeenCalled();

  picker.launchCameraAsync.mockRejectedValue({ code: "ERR_USER_REJECTED_PERMISSIONS" });
  expect((await addPhoto("camera")).status).toBe("denied");
});

test("a file that isn't a picture", async () => {
  mockSave.mockRejectedValueOnce(new Error("can't decode"));
  expect(await addPhoto("library")).toEqual({ status: "failed", reason: "unreadable" });
});

test("a photo never takes the last of the room, which is kept for words", async () => {
  browserWith(500_010);
  expect(await addPhoto("library")).toEqual({ status: "failed", reason: "full" });
  expect(photoIds()).toEqual([]);
  localStorage.setItem("clearing/r/reflections/2027-01-05", "x".repeat(1000)); // Still fits.
});

test("cleaning up removes only old photos that nothing mentions", async () => {
  const old = (name: string) => makeId(now() - 2 * DAY_MS, name);
  const [used, inDraft, forgotten] = [old("a"), old("b"), old("c")];
  const fresh = makeId(now() - 1000, "d");
  for (const id of [used, inDraft, forgotten, fresh])
    await keepPhoto(id, { uri: "", width: 1, height: 1, base64: "QUJD" });

  const data = applyChanges(emptyData(), [
    put("memories", { id: "m", createdAt: 1, updatedAt: 1, photoId: used } as Memory),
    put("profile", { id: "main", answers: { draft: JSON.stringify({ inDraft }) } } as never),
  ]);
  const loaded = { data, ready: true, durable: true, unreadable: false, saveFailed: false };
  // One of these could belong to a record that didn't load.
  removeOrphans({ ...loaded, unreadable: true });
  removeOrphans({ ...loaded, durable: false });
  expect(photoIds()).toHaveLength(4);

  removeOrphans(loaded);
  expect(photoIds().sort()).toEqual([used, inDraft, fresh].sort());
  deletePhoto(used);
  expect(photoUri(used)).toBeNull();
});

test("photos that came to a new phone without their words wait for the backup file", async () => {
  const week = makeId(now() - 7 * DAY_MS, "a");
  const later = makeId(now() - 6 * DAY_MS, "b");
  for (const id of [week, later])
    await keepPhoto(id, { uri: "", width: 1, height: 1, base64: "QUJD" });
  const state = { ready: true, durable: true, unreadable: false, saveFailed: false };

  // Nothing here yet, and then a first day on the new phone.
  removeOrphans({ ...state, data: emptyData() });
  const fresh = applyChanges(emptyData(), [
    patchMain(emptyData(), "profile", { why: "Room" }, now() - 2 * DAY_MS),
    put("settings", { ...DEFAULT_SETTINGS }), // Never saved like this, but 0 is no date.
  ]);
  removeOrphans({ ...state, data: fresh });
  expect(photoIds().sort()).toEqual([week, later].sort());

  // The words are back. One photo has its memory again, and nothing asks for the other.
  const at = now() - 7 * DAY_MS;
  const memory = { id: "m", createdAt: at, updatedAt: at, photoId: week } as Memory;
  removeOrphans({ ...state, data: applyChanges(fresh, [put("memories", memory)]) });
  expect(photoIds()).toEqual([week]);
});
