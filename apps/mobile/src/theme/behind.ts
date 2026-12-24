import * as SystemUI from "expo-system-ui";
import type { Colors } from "./tokens";

/** What shows behind the app for a moment, when a phone is turned or the keyboard comes and goes. */
export function paintBehind(color: Colors, _isDark: boolean): void {
  void SystemUI.setBackgroundColorAsync(color.page).catch(() => undefined);
}
