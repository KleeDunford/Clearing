import { StyleSheet } from "react-native";
import { scaleOf, T } from "@/components";
import { font, useTheme } from "@/theme";

/** A word written on a drawing. */
export function ByHand({ children, strong }: { children: string; strong?: boolean }) {
  const scale = scaleOf("heading", useTheme().textScale);
  return (
    <T
      tone={strong ? "brand" : "inkSoft"}
      style={[styles.hand, { fontSize: 18 * scale, lineHeight: 26 * scale }]}
    >
      {children}
    </T>
  );
}

const styles = StyleSheet.create({ hand: { fontFamily: font.serifItalic, letterSpacing: 0 } });
