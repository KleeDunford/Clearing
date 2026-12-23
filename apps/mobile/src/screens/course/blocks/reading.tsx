import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Card, T } from "@/components";
import { font, space, type, useTheme } from "@/theme";
import type { Block } from "../answers";

/** A short list. Steps are numbered in serif, the way a notebook would. */
export function Items({ block }: { block: Block<"items"> }) {
  const { color, textScale } = useTheme();
  return (
    <View role="list" style={styles.items}>
      {block.items.map((item, i) => (
        <View key={item} role="listitem" style={styles.item}>
          <View style={[styles.marker, { width: (block.numbered ? 26 : 14) * textScale }]}>
            {block.numbered ? (
              <T tone="brand" style={[styles.number, { fontSize: 23 * textScale }]}>
                {i + 1}
              </T>
            ) : (
              <View style={{ height: type.body.line * textScale, justifyContent: "center" }}>
                <View style={[styles.dot, { backgroundColor: color.brand }]} />
              </View>
            )}
          </View>
          <T style={styles.itemText}>{item}</T>
        </View>
      ))}
    </View>
  );
}

/** The one idea worth keeping from a card, under a stroke of the pen. */
export function KeyIdea({ block }: { block: Block<"key"> }) {
  const { color } = useTheme();
  return (
    <View style={styles.key}>
      <Svg width={64} height={8} viewBox="0 0 64 8" aria-hidden>
        <Path
          d="M2 5C12 1.5 24 2 34 4.2S54 6.5 62 2.8"
          stroke={color.gold}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <T as="heading" accessibilityRole="text">
        {block.text}
      </T>
    </View>
  );
}

/** A small story about an invented person. */
export function Example({ block }: { block: Block<"example"> }) {
  return (
    <Card tone="wash" style={styles.example}>
      <T style={styles.exampleTitle}>{block.title}</T>
      <T>{block.text}</T>
    </Card>
  );
}

/** A question, above whatever answers it. */
export function Question({ children }: { children: ReactNode }) {
  return <T as="strong">{children}</T>;
}

const styles = StyleSheet.create({
  items: { gap: space.m },
  item: { flexDirection: "row", gap: space.s },
  marker: { alignItems: "flex-start" },
  number: { fontFamily: font.serif },
  dot: { width: 7, height: 7, borderRadius: 4 },
  itemText: { flex: 1 },
  key: { gap: space.s, paddingTop: space.xs },
  example: { gap: space.s },
  exampleTitle: { fontFamily: font.serifItalic },
});
