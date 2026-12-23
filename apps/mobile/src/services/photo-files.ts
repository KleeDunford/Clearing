/**
 * Where photos are kept on a phone: one small JPEG each in the app's own documents folder.
 * Nothing here is sent anywhere. (Browsers: photo-files.web.ts.)
 */
import type { Id } from "@clearing/core";
import { Directory, File, Paths } from "expo-file-system";
import type { ImageResult } from "expo-image-manipulator";

const folder = () => new Directory(Paths.document, "photos");
const fileOf = (id: Id) => new File(folder(), `${id}.jpg`);

/** False when there was no room. */
export async function keepPhoto(id: Id, image: ImageResult): Promise<boolean> {
  try {
    folder().create({ intermediates: true, idempotent: true });
    await new File(image.uri).move(fileOf(id));
    return true;
  } catch {
    return false;
  }
}

export function photoUri(id: Id): string | null {
  const file = fileOf(id);
  return file.exists ? file.uri : null;
}

export function deletePhoto(id: Id) {
  const file = fileOf(id);
  if (file.exists) file.delete();
}

export function photoIds(): Id[] {
  if (!folder().exists) return [];
  return folder()
    .list()
    .map((entry) => entry.name.replace(/\.jpg$/, ""));
}

export function deleteAllPhotos() {
  if (folder().exists) folder().delete();
}

/**
 * The camera and the phone's pickers leave a copy in the app's cache: a full-size photo with its
 * location, or a whole backup file.
 */
export function dropPickedCopy(uri: string) {
  try {
    if (uri.startsWith(Paths.cache.uri)) new File(uri).delete();
  } catch {
    // The phone empties the cache by itself in time.
  }
}
