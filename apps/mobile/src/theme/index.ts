import { settingsOf } from "@clearing/core";
import { createContext, useContext, useMemo } from "react";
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

/** True on a piece of paper lying on the page. It keeps the light look in the dark: see <Paper>. */
export const OnPaper = createContext(false);

export function useTheme(): Theme {
  const settings = settingsOf(useData());
  const system = useColorScheme();
  const phoneCalm = useReducedMotion();
  const paper = useContext(OnPaper);
  const isDark =
    !paper && (settings.theme === "system" ? system === "dark" : settings.theme === "dark");
  const textScale = TEXT_SCALE[settings.textSize];
  const calm = settings.reduceMotion || phoneCalm;
  return useMemo(
    () => ({ color: isDark ? dark : light, isDark, textScale, calm }),
    [isDark, textScale, calm],
  );
}
