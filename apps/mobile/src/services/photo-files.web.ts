/**
 * Where photos are kept in a browser: localStorage, next to everything else Clearing saves. It
 * holds only a few megabytes for the whole app, so a photo may never take the last of it: what
 * someone writes matters more than a picture.
 */
import type { Id } from "@clearing/core";
import type { ImageResult } from "expo-image-manipulator";

const PREFIX = "clearing/photo/";
const ROOM_KEY = "clearing/room-check";
/** Characters kept free for words: a year or so of look-backs. A guess. */
const ROOM_FOR_WORDS = 500_000;

/** False when there was no room. */
export async function keepPhoto(id: Id, image: ImageResult): Promise<boolean> {
  URL.revokeObjectURL(image.uri);
  if (!image.base64) return false;
  try {
    localStorage.setItem(PREFIX + id, `data:image/jpeg;base64,${image.base64}`);
    localStorage.setItem(ROOM_KEY, " ".repeat(ROOM_FOR_WORDS));
    localStorage.removeItem(ROOM_KEY);
    return true;
  } catch {
    deletePhoto(id);
    return false;
  }
}

export function photoUri(id: Id): string | null {
  try {
    return localStorage.getItem(PREFIX + id);
  } catch {
    return null; // This browser blocks storage.
  }
}

export function deletePhoto(id: Id) {
  try {
    localStorage.removeItem(PREFIX + id);
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
}

export function photoIds(): Id[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .map((key) => key.slice(PREFIX.length));
  } catch {
    return [];
  }
}

export function deleteAllPhotos() {
  photoIds().forEach(deletePhoto);
}

export function dropPickedCopy(uri: string) {
  URL.revokeObjectURL(uri);
}

/** A browser leaves no copies behind. */
export function clearPickedCopies() {}
