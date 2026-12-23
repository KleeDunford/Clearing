import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";

/** The second half of a double tap lands within this. A guess, on the slow side. */
const DOUBLE_TAP_MS = 450;

/**
 * Shaky hands tap twice, and by the second tap the button under the finger belongs to the next
 * step: it would close the ending before it is read, or open something nobody asked for. When `on`
 * changes, nothing inside can be pressed until a second tap would be over.
 */
export function Steady({ on, children }: { on: string; children: ReactNode }) {
  const [settled, setSettled] = useState(on);
  useEffect(() => {
    if (settled === on) return;
    const timer = setTimeout(() => setSettled(on), DOUBLE_TAP_MS);
    return () => clearTimeout(timer);
  }, [on, settled]);
  return (
    <View style={{ flex: 1, pointerEvents: settled === on ? "auto" : "none" }}>{children}</View>
  );
}

/** The same for a page that another one closes onto: a second tap on Save opens nothing here. */
export function SteadyPage({ children }: { children: ReactNode }) {
  return <Steady on={useIsFocused() ? "front" : "behind"}>{children}</Steady>;
}
