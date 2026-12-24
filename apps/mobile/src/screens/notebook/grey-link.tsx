import { StyleSheet } from "react-native";
import { T, Tap } from "@/components";

/** A small action in a page. It looks as every small action does, and begins where the words do. */
export function GreyLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={styles.link}>
      <T as="label" tone="brand">
        {label}
      </T>
    </Tap>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: "flex-start", justifyContent: "center", minHeight: 48 },
});
