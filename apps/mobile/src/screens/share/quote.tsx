import { supporterSay } from "@clearing/content/supporter";
import { StyleSheet, Text, View } from "react-native";
import type { ReactNode } from "react";
import { spoken, T } from "@/components";
import { useTheme } from "@/theme";

/** Words to say out loud, large, with a small line over them that says when. */
export function Quote({
  over,
  heard = typeof over === "string" ? over : "",
  children,
}: {
  over: ReactNode;
  /** The small line as it is read out, when it is more than text. */
  heard?: string;
  children: string;
}) {
  return (
    <View
      role="listitem"
      accessible
      accessibilityLabel={spoken(heard, children)}
      style={styles.quote}
    >
      <T as="small" tone="inkSoft">
        {over}
      </T>
      <T as="heading" accessibilityRole="text">
        {`“${children}”`}
      </T>
    </View>
  );
}

/** The words that come out first, quiet and struck through, and better ones. */
export function Better({ instead, say }: { instead: string; say: string }) {
  const { color } = useTheme();
  const words = supporterSay;
  return (
    <Quote
      heard={spoken(`${words.instead}: ${instead}`, `${words.say}:`)}
      over={
        <>
          {`${words.instead} `}
          <Text style={[styles.struck, { textDecorationColor: color.lineStrong }]}>{instead}</Text>
        </>
      }
    >
      {say}
    </Quote>
  );
}

/** Several of them, well apart. */
export function Quotes({ children }: { children: ReactNode }) {
  return (
    <View role="list" style={styles.quotes}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  quotes: { gap: 28 },
  quote: { gap: 6 },
  struck: { textDecorationLine: "line-through" },
});
