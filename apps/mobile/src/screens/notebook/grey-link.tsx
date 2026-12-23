import { StyleSheet } from "react-native";
import { spoken, T, Tap } from "@/components";

/** The quiet way out at the end of a page: small and grey, and still easy to hit. */
export function GreyLink({
  label,
  about,
  onPress,
}: {
  label: string;
  /** What it is about, for a screen reader, where a page has several with the same words. */
  about?: string;
  onPress: () => void;
}) {
  return (
    <Tap onPress={onPress} accessibilityLabel={spoken(label, about)} style={styles.link}>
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
