import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
export { useColorScheme } from "react-native";

export function useReducedMotion(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setOn);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setOn);
    return () => sub.remove();
  }, []);
  return on;
}
