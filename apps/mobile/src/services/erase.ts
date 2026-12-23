/** "Erase everything" in Settings: records, photos, reminders and the sign-in on this device. */
import { Platform } from "react-native";
import { META_KEY } from "@/data/storage";
import { store } from "@/data/store";
import { clearBackupCopies } from "./backup-file";
import { shiftClock } from "./clock";
import { forgetHeld } from "./forget";
import { clearPickedCopies } from "./photo-files";
import { deleteAllPhotos } from "./photos";
import { clearReminders } from "./reminders";
import { forgetAccount } from "./sync";

/**
 * "failed" means some of it may still be here: say so, and let them try again. Each part is tried
 * whatever happens to the others.
 */
export async function eraseAll(): Promise<"erased" | "failed"> {
  const parts = await Promise.allSettled([
    // First, so that copying has stopped before the records go.
    forgetAccount(),
    store.erase(),
    clearReminders(),
    attempt(deleteAllPhotos),
    attempt(clearBackupCopies),
    attempt(clearPickedCopies),
    attempt(forgetHeld),
  ]);
  shiftClock(0); // Preview only: where its jump was kept has been erased too, so keep it again.
  return parts.every((p) => p.status === "fulfilled") ? "erased" : "failed";
}

const attempt = async (part: () => void) => part();

/**
 * In a browser, Clearing may be open in another tab. That one still shows everything, and what it
 * saves next would bring some of it back. So when a tab erases, the others start again.
 */
export function followErase() {
  if (Platform.OS !== "web") return;
  // A browser tells every tab but the one that made the change.
  window.addEventListener("storage", ({ key, newValue }) => {
    if (key !== META_KEY || newValue !== null) return;
    store.stopSaving();
    window.location.reload();
  });
}
