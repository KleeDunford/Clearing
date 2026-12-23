import { StyleSheet } from "react-native";
import { T } from "@/components";
import { font } from "@/theme";

/** The person's own answer or words, set like handwriting in the notebook. */
export function Said({ children }: { children: string }) {
  return (
    <T tone="inkSoft" style={styles.said}>
      {children}
    </T>
  );
}

const styles = StyleSheet.create({
  said: { fontFamily: font.serifItalic, letterSpacing: 0 },
});
