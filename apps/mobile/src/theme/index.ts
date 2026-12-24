import { settingsOf } from "@clearing/core";
import { createContext, useContext, useMemo } from "react";
import { useLetters } from "./letters";
import { useColorScheme, useReducedMotion } from "./system";
import { useData } from "@/data";
import { dark, light, paperAtNight, TEXT_SCALE } from "./tokens";
import type { Colors } from "./tokens";

export * from "./tokens";
export { InColumns, useDrawing, useRoom, useWide } from "./use-room";
export type { DrawingPlace } from "./use-room";

export interface Theme {
  color: Colors;
  isDark: boolean;
  /**
   * Multiply font sizes by this. `<T>` already does. It holds the setting here and, in a browser,
   * what the browser was asked for. A phone's own text size comes on top by itself (useRoom).
   */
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
  const letters = useLetters();
  const textScale = TEXT_SCALE[settings.textSize] * letters;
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
