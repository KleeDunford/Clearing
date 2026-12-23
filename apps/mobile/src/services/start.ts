/** Runs once, after data has loaded. Each service adds its own start here. */
import { notifications, reminders } from "@clearing/content/settings";
import { store } from "@/data/store";
import { clearBackupCopies } from "./backup-file";
import { removeOrphans } from "./photos";
import { startReminders } from "./reminders";

export function startServices() {
  startReminders({ ...notifications, channel: reminders.title });
  tidyFiles();
  // Sync starts here, on its own line.
}

function tidyFiles() {
  try {
    clearBackupCopies();
    // With nothing loaded, every photo would look forgotten.
    if (store.getState().durable) removeOrphans(store.getData());
  } catch {
    // Tidying can wait for the next start.
  }
}
