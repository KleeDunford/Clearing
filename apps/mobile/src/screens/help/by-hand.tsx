import { helpScreen } from "@clearing/content/help";
import type { HelpAction } from "@clearing/content/help";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, say, T, Tap } from "@/components";
import { copyText } from "@/services/share";
import { size, space, useTheme } from "@/theme";
import { plainly } from "./device";

/** "Call" and "Text" get a column of their own, so the numbers stand under each other. */
const COLUMN = 40;

/** A number to use on any phone, or an address to type: large, easy to select, easy to copy. */
export function ByHand({ action, both }: { action: HelpAction; both?: boolean }) {
  const { color, textScale } = useTheme();
  const [result, setResult] = useState<"copied" | "copyFailed" | null>(null);
  const what = plainly(action);
  const isNumber = action.kind !== "web";
  // "Text HOME to 741741": what to do, then the word to send, then the number.
  const before = action.label.endsWith(what) ? action.label.slice(0, -what.length).trim() : "";
  const [verb = "", ...word] = before.split(" ");
  const copied = result === "copied";
  const copy = async () => {
    const done = (await copyText(what)) ? "copied" : "copyFailed";
    setResult(done);
    say(helpScreen[done], done === "copied" ? "next" : "now");
  };
  const spoken = action.spoken ?? action.label;
  return (
    <View>
      <View style={styles.row}>
        <View
          accessible={isNumber}
          accessibilityLabel={
            !isNumber ? undefined : both ? spoken.replace(/^\w+/, helpScreen.callOrText) : spoken
          }
          style={styles.words}
        >
          {isNumber ? (
            <T tone="inkSoft" style={!both && { minWidth: COLUMN * textScale }}>
              {both ? helpScreen.callOrText : verb}
            </T>
          ) : null}
          {word.length ? <T tone="inkSoft">{word.join(" ")}</T> : null}
          <T as={isNumber ? "title" : "body"} accessibilityRole="text" selectable>
            {what}
          </T>
        </View>
        <Tap onPress={copy} accessibilityLabel={helpScreen.copyThis(what)} style={styles.copy}>
          <Icon name={copied ? "check" : "copy"} size={20} color={color.brand} />
          <T as="label" tone="brand">
            {copied ? helpScreen.copied : helpScreen.copy}
          </T>
        </Tap>
      </View>
      {result === "copyFailed" ? <T as="small">{helpScreen.copyFailed}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    // The longest number and Copy fit on one line in half a tablet's width.
    columnGap: space.xs,
    minHeight: size.target,
  },
  words: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: space.s,
    flexShrink: 1,
  },
  // Always at the edge, under the one above it, also when it has a line of its own.
  copy: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    marginLeft: "auto",
    // As wide as "Copied", or it would move when it is pressed.
    minWidth: 84,
    justifyContent: "flex-end",
  },
});
