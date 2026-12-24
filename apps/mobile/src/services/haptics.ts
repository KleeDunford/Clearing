import { settingsOf } from "@clearing/core";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { store } from "@/data/store";

/** A light tap for a choice, a soft success for something finished. Never for a slip. */
export function tap(kind: "choice" | "done" = "choice") {
  if (Platform.OS === "web" || !settingsOf(store.getData()).haptics) return;
  if (kind === "done") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else void Haptics.selectionAsync();
}
