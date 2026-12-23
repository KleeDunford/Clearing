import { Linking, Platform } from "react-native";
import { Button } from "@/components";

/**
 * False on computers and iPads, where the button would do nothing and say nothing. The number is
 * in the words above it, to use on any phone.
 */
function canCall(): boolean {
  if (Platform.OS === "ios") return !Platform.isPad;
  if (Platform.OS === "web") return /iPhone|iPod|Android.+Mobile/.test(navigator.userAgent);
  return true;
}

/** Opens the phone with the number in it. The phone still asks, or waits for the call button. */
export function PhoneButton({ label, number }: { label: string; number: string }) {
  if (!canCall()) return null;
  return (
    <Button
      kind="secondary"
      icon="phone"
      label={label}
      hint={number}
      onPress={() => {
        const href = `tel:${number.replaceAll("-", "")}`;
        // In a phone's browser, openURL would leave an empty tab behind.
        if (Platform.OS === "web") window.location.assign(href);
        else Linking.openURL(href).catch(() => {});
      }}
    />
  );
}
