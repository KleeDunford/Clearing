import { useEffect, useRef } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/** iPhones have no live regions, so what appears in one is read out this way. */
export function useAnnounce(text: string | undefined) {
  const heard = useRef(text);
  useEffect(() => {
    if (Platform.OS === "ios" && text && text !== heard.current)
      AccessibilityInfo.announceForAccessibility(text);
    heard.current = text;
  }, [text]);
}
