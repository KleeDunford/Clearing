import { settingsOf } from "@clearing/core";
import { createContext, useContext, useMemo } from "react";
import { useColorScheme, useReducedMotion } from "./system";
import { useData } from "@/data";
import { dark, light, paperAtNight, TEXT_SCALE } from "./tokens";
import type { Colors } from "./tokens";

export * from "./tokens";
export { useRoom, useWide } from "./use-room";

export interface Theme {
  color: Colors;
  isDark: boolean;
  /** Multiply font sizes by this. `<T>` already does. */
  textScale: number;
  /** True when the phone or the app's own setting asks for less movement. */
  calm: boolean;
}

/** True inside a `<Paper>`, where words and drawings are in dark ink at night too. */
export const OnPaper = createContext(false);

export function useTheme(): Theme {
  const settings = settingsOf(useData());
  const system = useColorScheme();
  const phoneCalm = useReducedMotion();
  const onPaper = useContext(OnPaper);
  const night = settings.theme === "system" ? system === "dark" : settings.theme === "dark";
  const textScale = TEXT_SCALE[settings.textSize];
  const calm = settings.reduceMotion || phoneCalm;
  return useMemo(
    () => ({
      color: !night ? light : onPaper ? paperAtNight : dark,
      isDark: night && !onPaper,
      textScale,
      calm,
    }),
    [night, onPaper, textScale, calm],
  );
}
