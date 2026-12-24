import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { BackHandler } from "react-native";

/**
 * What the browser's own Back does on a page: see way-back.web.ts. A phone's app has nothing to do
 * here: there a <Modal> hears of the way back by itself (onRequestClose).
 */
export function useWayBack(_steps: number, _goBack: () => void) {}

/** What an Android phone's own way back does on this page. Left out, it leaves the page. */
export function usePhoneBack(goBack?: () => void) {
  // Only while this page is in front: a page opened from it has its own way back.
  useFocusEffect(
    useCallback(() => {
      if (!goBack) return;
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );
}
