import { backup as words } from "@clearing/content/settings";
import { exportData, patchMain } from "@clearing/core";
import type { Ms } from "@clearing/core";
import Constants from "expo-constants";
import { useState } from "react";
import { Platform } from "react-native";
import { commit, store } from "@/data";
import { saveBackupFile } from "@/services/backup-file";
import { now } from "@/services/clock";

/** "December 20, 2026", the day on the wall and not the journal day. */
export const calendarDay = (ms: Ms) =>
  new Date(ms).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** Where a file goes is different, and so are the words about it. */
export const HERE = Platform.OS === "web" ? "browser" : "phone";

const two = (n: number) => String(n).padStart(2, "0");

/** Makes a backup file and hands it over, and remembers when. */
export function useSaveFile() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  async function save() {
    if (state === "busy") return;
    setState("busy");
    const at = now();
    const d = new Date(at);
    const date = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
    const file = exportData(store.getData(), at, Constants.expoConfig?.version ?? "");
    const result = await saveBackupFile(JSON.stringify(file), words.save.fileName(date));
    if (result === "ready")
      void commit([patchMain(store.getData(), "settings", { backedUpAt: at }, now())]);
    setState(result === "ready" ? "done" : "failed");
  }
  return { state, save };
}
