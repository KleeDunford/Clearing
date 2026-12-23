import { StyleSheet } from "react-native";
import { T, Tap } from "@/components";

/** The quiet way out at the end of a page: small and grey, and still easy to hit. */
export function GreyLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={styles.link}>
      <T as="small" tone="inkSoft" style={styles.words}>
        {label}
      </T>
    </Tap>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: "flex-start", justifyContent: "center", minHeight: 48 },
  words: { textDecorationLine: "underline" },
});
