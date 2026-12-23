import { helpScreen } from "@clearing/content/help";
import type { HelpAction } from "@clearing/content/help";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { copyText } from "@/services/share";
import { size, space, useTheme } from "@/theme";
import { plainly } from "./device";

/** A number to use on any phone, or an address to type: large, easy to select, easy to copy. */
export function ByHand({ action, canCopy = true }: { action: HelpAction; canCopy?: boolean }) {
  const { color } = useTheme();
  const [result, setResult] = useState<"copied" | "copyFailed" | null>(null);
  const what = plainly(action);
  const isNumber = action.kind !== "web";
  const before = action.label.endsWith(what)
    ? action.label.slice(0, -what.length).trim()
    : action.label;
  const copied = result === "copied";
  return (
    <View>
      <View style={styles.row}>
        <View
          accessible={isNumber}
          accessibilityLabel={isNumber ? (action.spoken ?? action.label) : undefined}
          style={styles.words}
        >
          {/* "Text HOME to" is quieter than the number, and wraps before it, never inside it. */}
          {isNumber ? <T tone="inkSoft">{before}</T> : null}
          <T
            as={!isNumber ? "body" : what.length > 6 ? "heading" : "title"}
            accessibilityRole="text"
            selectable
          >
            {what}
          </T>
        </View>
        {canCopy ? (
          <Tap
            onPress={async () => setResult((await copyText(what)) ? "copied" : "copyFailed")}
            accessibilityLabel={helpScreen.copyThis(what)}
            style={styles.copy}
          >
            <Icon name={copied ? "check" : "copy"} size={20} color={color.brand} />
            <T as="label" tone="brand" accessibilityLiveRegion="polite">
              {copied ? helpScreen.copied : helpScreen.copy}
            </T>
          </Tap>
        ) : null}
      </View>
      {result === "copyFailed" ? (
        <T as="small" accessibilityLiveRegion="polite">
          {helpScreen.copyFailed}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Narrow enough that Copy stays beside its number on a computer.
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: space.l,
    maxWidth: 340,
    minHeight: size.target,
  },
  words: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: space.s,
    flexShrink: 1,
  },
  copy: { flexDirection: "row", alignItems: "center", gap: space.s },
});
