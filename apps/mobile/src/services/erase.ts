/** "Erase everything" in Settings: records, photos, reminders and any sign-in on this device. */
import { store } from "@/data/store";
import { clearBackupCopies } from "./backup-file";
import { shiftClock } from "./clock";
import { deleteAllPhotos } from "./photos";
import { clearReminders } from "./reminders";
import { forget } from "./sync";

/**
 * "failed" means some of it may still be here: say so, and let them try again. Each part is tried
 * whatever happens to the others.
 */
export async function eraseAll(): Promise<"erased" | "failed"> {
  const parts = await Promise.allSettled([
    store.erase(),
    forget(),
    clearReminders(),
    attempt(deleteAllPhotos),
    attempt(clearBackupCopies),
  ]);
  shiftClock(0); // Preview only: where its jump was kept has been erased too, so keep it again.
  return parts.every((p) => p.status === "fulfilled") ? "erased" : "failed";
}

const attempt = async (part: () => void) => part();
