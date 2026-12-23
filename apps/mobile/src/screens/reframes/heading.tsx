import { StyleSheet, View } from "react-native";
import { T } from "@/components";
import { space } from "@/theme";

/** The title of a page, and the quiet line under it. Inside the page, so it turns with it. */
export function Heading({ title, lede }: { title: string; lede?: string }) {
  return (
    <View style={styles.heading}>
      <T as="title">{title}</T>
      {lede ? <T tone="inkSoft">{lede}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({ heading: { gap: space.s, marginBottom: space.xs } });
