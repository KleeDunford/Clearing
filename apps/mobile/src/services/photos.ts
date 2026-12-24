/**
 * Photos of things. They are made small, lose their location, and stay on this device: never
 * uploaded, never in a backup file (X4). A record holds only the photo's id.
 */
import { DAY_MS, makeId } from "@clearing/core";
import type { Id, Stamped } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useMemo } from "react";
import { Linking, Platform } from "react-native";
import type { StoreState } from "@/data/store";
import { now } from "./clock";
import { deletePhoto, dropPickedCopy, keepPhoto, photoIds, photoUri } from "./photo-files";

/** `deletePhoto(id)`: call it with the commit that takes the id out of its record. */
export { deleteAllPhotos, deletePhoto } from "./photo-files";

export type AddPhotoResult =
  | { status: "added"; id: Id }
  | { status: "cancelled" }
  /** The phone won't let Clearing use the camera. Choosing a photo still works. */
  | { status: "denied"; openSettings: () => Promise<void> }
  /** "full": no room left, which in practice means a browser. "unreadable": not a usable picture. */
  | { status: "failed"; reason: "full" | "unreadable" };

/** Longest side, in pixels: sharp on a phone, and small enough to keep hundreds. */
const LONGEST_SIDE = 1200;

/**
 * Takes a photo or picks one. Call it straight from a press: browsers only open the picker then.
 * Asks for the camera only when the camera is chosen; picking needs no permission.
 */
export async function addPhoto(from: "camera" | "library"): Promise<AddPhotoResult> {
  let original: string | undefined;
  try {
    if (from === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
      return denied();
    const open =
      from === "camera" ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    original = (await open({ mediaTypes: ["images"], exif: false, quality: 1 })).assets?.[0]?.uri;
    if (!original) return { status: "cancelled" };

    const small = await shrink(original);
    const id = makeId(now(), randomUUID());
    return (await keepPhoto(id, small))
      ? { status: "added", id }
      : { status: "failed", reason: "full" };
  } catch (error) {
    // Android 9 and older also ask about storage, inside the camera call.
    if ((error as { code?: string }).code === "ERR_USER_REJECTED_PERMISSIONS") return denied();
    return { status: "failed", reason: "unreadable" };
  } finally {
    if (original) dropPickedCopy(original);
  }
}

const denied = (): AddPhotoResult => ({
  status: "denied",
  openSettings: () => Linking.openSettings(),
});

/** Drawing the picture again as a new JPEG is what drops the location and everything else in it. */
async function shrink(uri: string) {
  const bounds = { maxWidth: LONGEST_SIDE, maxHeight: LONGEST_SIDE };
  const context = ImageManipulator.manipulate(uri, bounds);
  const image = await context.renderAsync();
  try {
    return await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.7,
      base64: Platform.OS === "web",
    });
  } finally {
    image.release();
    context.release();
  }
}

/** The picture to show, or null when there is none here: removed, or taken on another device. */
export function usePhoto(id: Id | null): string | null {
  return useMemo(() => (id ? photoUri(id) : null), [id]);
}

/**
 * Deletes photos that nothing points at, left behind when a pause or a memory was started and never
 * saved. Looks for the id anywhere in the data, so an unfinished draft keeps its photo too. Does
 * nothing if any record didn't load, because that record's photo would look forgotten.
 *
 * Photos older than everything written here stay as well. An iPhone set up from another one's
 * iCloud backup has the photos and not the words, and the words may still come from a backup file.
 */
export function removeOrphans({ data, durable, unreadable }: StoreState) {
  if (!durable || unreadable) return;
  const began = Object.values(data)
    .flatMap((records) => Object.values(records) as Stamped[])
    .reduce((first, record) => Math.min(first, record.createdAt || first), Infinity);
  const old = photoIds().filter((id) => now() - madeAt(id) > DAY_MS && madeAt(id) >= began);
  if (!old.length) return;
  const everything = JSON.stringify(data);
  old.filter((id) => !everything.includes(id)).forEach(deletePhoto);
}

/** An id starts with the time it was made (`makeId`). */
const madeAt = (id: Id) => parseInt(id.split("-")[0] ?? "", 36);
