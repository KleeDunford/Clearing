import { notifications, reminders } from "@clearing/content/settings";
import { store } from "@/data/store";
import { clearBackupCopies } from "./backup-file";
import { removeOrphans } from "./photos";
import { startReminders } from "./reminders";
import { startSync } from "./sync";

export function startServices() {
  startReminders({ ...notifications, channel: reminders.title });
  tidyFiles();
  startSync();
}

function tidyFiles() {
  try {
    clearBackupCopies();
    removeOrphans(store.getState());
  } catch {
    // Tidying can wait for the next start.
  }
}
