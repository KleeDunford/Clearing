import { settingsOf } from "@clearing/core";
import { useMemo } from "react";
import { useColorScheme, useReducedMotion } from "./system";
import { useData } from "@/data";
import { dark, light, TEXT_SCALE } from "./tokens";
import type { Colors } from "./tokens";

export * from "./tokens";
export { useRoom } from "./use-room";

export interface Theme {
  color: Colors;
  isDark: boolean;
  /** Multiply font sizes by this. `<T>` already does. */
  textScale: number;
  /** True when the phone or the app's own setting asks for less movement. */
  calm: boolean;
}

export function useTheme(): Theme {
  const settings = settingsOf(useData());
  const system = useColorScheme();
  const phoneCalm = useReducedMotion();
  const isDark = settings.theme === "system" ? system === "dark" : settings.theme === "dark";
  const textScale = TEXT_SCALE[settings.textSize];
  const calm = settings.reduceMotion || phoneCalm;
  return useMemo(
    () => ({ color: isDark ? dark : light, isDark, textScale, calm }),
    [isDark, textScale, calm],
  );
}
