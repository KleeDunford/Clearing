import { useEffect, useId, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { listen, say } from "./say";
import type { Saying } from "./say";
import { T } from "./text";

export { say } from "./say";

/** Says something when it comes up or changes, as a live region should but often doesn't. */
export function useSay(words: string | null | undefined, when?: Saying["when"]) {
  useEffect(() => {
    if (words) say(words, when);
  }, [words, when]);
}

/** Where a browser listens. One at the root of the app, and one in every panel while it's open. */
export function Announcer() {
  const [said, setSaid] = useState<Saying | null>(null);
  const id = useId();
  useEffect(() => (Platform.OS === "web" ? listen(setSaid) : undefined), []);
  if (Platform.OS !== "web") return null;
  return (["next", "now"] as const).map((when) => (
    <View
      key={when}
      nativeID={`${id}${when}`}
      role={when === "now" ? "alert" : "status"}
      aria-live={when === "now" ? "assertive" : "polite"}
      style={styles.unseen}
    >
      <T>{said?.when === when ? said.words : ""}</T>
    </View>
  ));
}

const styles = StyleSheet.create({
  unseen: { position: "absolute", width: 1, height: 1, overflow: "hidden", pointerEvents: "none" },
});
