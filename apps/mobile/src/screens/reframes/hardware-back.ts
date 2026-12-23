import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { BackHandler, Platform } from "react-native";

/**
 * The phone's own back button does what the arrow does, while this screen is the one in front.
 * Null leaves it to a part of the screen that listens for itself.
 */
export function useHardwareBack(goBack: (() => void) | null) {
  useFocusEffect(
    useCallback(() => {
      if (!goBack || Platform.OS === "web") return;
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );
}
