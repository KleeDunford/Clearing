/** The phone side of backup files and erasing, with a pretend disk. The browser side is checked in a browser. */
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { store } from "@/data/store";
import { clearBackupCopies, pickBackupFile, saveBackupFile } from "./backup-file";
import { eraseAll } from "./erase";
import { onErase } from "./forget";
import { clearPickedCopies, deletePhoto, keepPhoto, photoUri } from "./photo-files";
import { deleteAllPhotos } from "./photos";
import { clearReminders } from "./reminders";

const mockDisk = new Map<string, string>();
let mockLocked = false;
jest.mock("expo-file-system", () => {
  class Entry {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((p) => (typeof p === "string" ? p : p.uri)).join("/");
    }
    get exists() {
      return [...mockDisk.keys()].some((k) => k === this.uri || k.startsWith(`${this.uri}/`));
    }
    get size() {
      return mockDisk.get(this.uri)?.length ?? 0;
    }
    create() {}
    move = async (to: Entry) => {
      if (mockLocked) throw new Error("no room");
      mockDisk.set(to.uri, mockDisk.get(this.uri)!);
      mockDisk.delete(this.uri);
    };
    delete() {
      if (mockLocked) throw new Error("locked");
      for (const k of [...mockDisk.keys()]) if (k.startsWith(this.uri)) mockDisk.delete(k);
    }
    write = async (text: string) => void mockDisk.set(this.uri, text);
    text = async () => mockDisk.get(this.uri);
  }
  return { Directory: Entry, File: Entry, Paths: { cache: { uri: "cache" }, document: "docs" } };
});
jest.mock("expo-sharing", () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
jest.mock("./reminders", () => ({ clearReminders: jest.fn(async () => {}) }));
jest.mock("./photos", () => ({ deleteAllPhotos: jest.fn() }));

beforeEach(() => mockDisk.clear());

test("a backup goes to the share menu, and its copy goes at the next start", async () => {
  expect(await saveBackupFile("{}", "one.json")).toBe("ready");
  expect(Sharing.shareAsync).toHaveBeenCalledWith("cache/backup/one.json", expect.anything());
  expect(await saveBackupFile("{}", "two.json")).toBe("ready");
  expect([...mockDisk.keys()]).toEqual(["cache/backup/two.json"]); // Only ever one.
  clearBackupCopies();
  expect(mockDisk.size).toBe(0);

  jest.mocked(Sharing.shareAsync).mockRejectedValueOnce(new Error("no menu"));
  expect(await saveBackupFile("{}", "one.json")).toBe("failed");
});

test("picking a backup gives its text and leaves no copy behind", async () => {
  const pick = jest.mocked(DocumentPicker.getDocumentAsync);
  const file = { name: "b.json", uri: "cache/picked.json", lastModified: 0 };
  mockDisk.set(file.uri, '{"a":1}');
  pick.mockResolvedValue({ canceled: false, assets: [file] });
  expect(await pickBackupFile()).toEqual({ status: "picked", text: '{"a":1}' });
  expect(mockDisk.size).toBe(0);

  // A copy that won't go is no reason to say the backup couldn't be read.
  mockDisk.set(file.uri, "{}");
  mockLocked = true;
  expect(await pickBackupFile()).toEqual({ status: "picked", text: "{}" });
  mockLocked = false;

  pick.mockResolvedValue({ canceled: true, assets: null });
  expect(await pickBackupFile()).toEqual({ status: "cancelled" });
  pick.mockRejectedValue(new Error("gone"));
  expect(await pickBackupFile()).toEqual({ status: "failed" });
});

test("copies the phone made for a photo or a picked file are cleared away, and nothing else", async () => {
  for (const name of ["ImagePicker/a.jpg", "ImageManipulator/b.jpg", "DocumentPicker/c.json"])
    mockDisk.set(`cache/${name}`, "x");
  mockDisk.set("cache/ExponentAsset-1.ttf", "a font");
  clearPickedCopies();
  expect([...mockDisk.keys()]).toEqual(["cache/ExponentAsset-1.ttf"]);
});

test("a photo's id from a backup file can't point outside the photos", async () => {
  mockDisk.set("cache/ImageManipulator/1.jpg", "picture");
  await keepPhoto("abc-1", { uri: "cache/ImageManipulator/1.jpg", width: 1, height: 1 });
  expect([...mockDisk.keys()]).toEqual(["docs/photos/abc-1.jpg"]);
  expect(photoUri("abc-1")).toBe("docs/photos/abc-1.jpg");

  mockDisk.set("docs/photos/../other.jpg", "not a photo of ours");
  expect(photoUri("../other")).toBeNull();
  deletePhoto("../other");
  expect(mockDisk.has("docs/photos/../other.jpg")).toBe(true);
});

test("erasing tries every part, and says so when one of them fails", async () => {
  const erase = jest.spyOn(store, "erase").mockResolvedValue();
  let held = "I might need it one day";
  onErase(() => (held = ""));
  expect(await eraseAll()).toBe("erased");
  expect(held).toBe("");
  erase.mockRejectedValueOnce(new Error("disk"));
  expect(await eraseAll()).toBe("failed");
  expect(clearReminders).toHaveBeenCalledTimes(2);
  expect(deleteAllPhotos).toHaveBeenCalledTimes(2);
});
