import { notifications, reminders } from "@clearing/content/settings";
import { store } from "@/data/store";
import { clearBackupCopies } from "./backup-file";
import { followErase } from "./erase";
import { askToKeepFirstWords } from "./keep-storage";
import { clearPickedCopies } from "./photo-files";
import { removeOrphans } from "./photos";
import { startReminders } from "./reminders";
import { startSync } from "./sync";

export function startServices() {
  startReminders({ ...notifications, channel: reminders.title });
  tidyFiles();
  followErase();
  askToKeepFirstWords();
  startSync();
}

function tidyFiles() {
  try {
    clearBackupCopies();
    clearPickedCopies();
    removeOrphans(store.getState());
  } catch {
    // Tidying can wait for the next start.
  }
}
