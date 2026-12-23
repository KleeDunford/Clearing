import { useEffect, useId, useState } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View } from "react-native";
import { T } from "./text";

/**
 * Says what has just changed, to someone who listens to the app: "Added.", "Now 2 of 5". For
 * anything that happens away from where they are. What they can see is up to the screen.
 *
 *   say(words.added);
 *   say(words.notSaved, "now");       cuts in, for something that went wrong
 */
export function say(words: string, when: "next" | "now" = "next") {
  if (!words) return;
  if (Platform.OS === "web") {
    waiting.push({ words, when });
    clearTimeout(timer);
    timer = setTimeout(speak, GATHER);
  } else if (Platform.OS === "ios") {
    AccessibilityInfo.announceForAccessibilityWithOptions(words, { queue: when === "next" });
  } else AccessibilityInfo.announceForAccessibility(words);
}

/** Says something when it comes up or changes, as a live region should but often doesn't. */
export function useSay(words: string | null | undefined, when?: "next" | "now") {
  useEffect(() => {
    if (words) say(words, when);
  }, [words, when]);
}

/** Browsers say what is put into a region that was already there, and only if it is new to it. */
const GATHER = 150;
const HEARD = 4000;
interface Saying {
  words: string;
  when: "next" | "now";
}
let waiting: Saying[] = [];
let turn = "";
let timer: ReturnType<typeof setTimeout> | undefined;
/** The last one on the page is the one to use: an open panel makes everything else unheard. */
const regions: ((said: Saying | null) => void)[] = [];

function speak() {
  const all = waiting;
  waiting = [];
  const region = regions.at(-1);
  // The same words twice would be no news to it. A space at the end makes them new.
  turn = turn ? "" : "\u00a0";
  region?.({
    words: all.map((s) => s.words).join(" ") + turn,
    when: all.some((s) => s.when === "now") ? "now" : "next",
  });
  // Gone again, so nobody who reads down the page finds it there, and it can be said again.
  timer = setTimeout(() => region?.(null), HEARD);
}

/** Where a browser listens. One at the root of the app, and one in every panel while it's open. */
export function Announcer() {
  const [said, setSaid] = useState<Saying | null>(null);
  const id = useId();
  useEffect(() => {
    if (Platform.OS !== "web") return;
    regions.push(setSaid);
    return () => void regions.splice(regions.indexOf(setSaid), 1);
  }, []);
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
