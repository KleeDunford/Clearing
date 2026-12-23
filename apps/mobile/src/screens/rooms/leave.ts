import { useNavigation, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useEffect, useRef } from "react";
import { BackHandler, Platform } from "react-native";

/**
 * Goes back to where the person came from, or to `home` when the page was opened from a link.
 * Once: a double tap while the page slides away must not go back two pages.
 */
export function useLeave(home: Href): () => void {
  const router = useRouter();
  const left = useRef(false);
  return () => {
    if (left.current) return;
    left.current = true;
    if (router.canGoBack()) router.back();
    else router.replace(home);
  };
}

/** What the phone's own back button does while `on`. Browsers have no such button. */
export function usePhoneBack(on: boolean, goBack: () => void) {
  useEffect(() => {
    if (!on || Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [on, goBack]);
}

/** While `on`, an iPhone's swipe from the edge does nothing: it would leave without asking. */
export function useNoSwipeBack(on: boolean) {
  const navigation = useNavigation();
  useEffect(() => navigation.setOptions({ gestureEnabled: !on }), [navigation, on]);
}
