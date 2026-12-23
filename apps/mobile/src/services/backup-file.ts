/**
 * Getting a backup file out of the app and back in. What is inside the file belongs to core/backup;
 * here it is only text.
 */
import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

/** "ready": handed to the share menu or downloaded. No phone says where it went from there. */
export type SaveBackupResult = "ready" | "failed";

export type PickBackupResult =
  { status: "picked"; text: string } | { status: "cancelled" } | { status: "failed" };

/** Far bigger than any backup. Someone who picks a film by mistake shouldn't crash the app. */
const TOO_BIG = 50_000_000;

const folder = () => new Directory(Paths.cache, "backup");

export async function saveBackupFile(json: string, filename: string): Promise<SaveBackupResult> {
  try {
    if (Platform.OS === "web") download(json, filename);
    else {
      clearBackupCopies();
      folder().create();
      const file = new File(folder(), filename);
      await file.write(json);
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json" });
    }
    return "ready";
  } catch {
    return "failed";
  }
}

/**
 * The file handed to the share menu holds everything they have written. It can't be deleted right
 * away, because the app they sent it to may still be reading it, so it goes at the next start.
 */
export function clearBackupCopies() {
  if (Platform.OS !== "web" && folder().exists) folder().delete();
}

function download(json: string, filename: string) {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Call it straight from a press. Whether the text is a Clearing backup is for core/backup to say. */
export async function pickBackupFile(): Promise<PickBackupResult> {
  try {
    // Any type: some phones don't know a .json file for what it is, and would gray it out.
    const asset = (await DocumentPicker.getDocumentAsync({ type: "*/*" })).assets?.[0];
    if (!asset) return { status: "cancelled" };
    const file = asset.file ?? new File(asset.uri);
    try {
      return { status: "picked", text: file.size > TOO_BIG ? "" : await file.text() };
    } finally {
      // The picker made a copy in the app's cache.
      if (file instanceof File) file.delete();
    }
  } catch {
    return { status: "failed" };
  }
}
