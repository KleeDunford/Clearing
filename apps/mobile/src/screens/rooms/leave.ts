import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useEffect } from "react";
import { BackHandler, Platform } from "react-native";

/** Goes back to where the person came from, or to `home` when the page was opened from a link. */
export function useLeave(home: Href): () => void {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace(home));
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
