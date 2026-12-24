import { createContext, useContext, useRef } from "react";
import type { ViewInstance } from "react-native";

/** Inside a <Sheet>, brings the current choice into sight when the panel opens. */
export const ShowCurrent = createContext<((node: ViewInstance) => void) | null>(null);

/** For one choice of a list: spread it on the row, and a panel opens at the row that is `on`. */
export function useCurrent(on: boolean) {
  const show = useContext(ShowCurrent);
  const ref = useRef<ViewInstance>(null);
  const onLayout = show && on ? () => ref.current && show(ref.current) : undefined;
  return { ref, onLayout };
}
