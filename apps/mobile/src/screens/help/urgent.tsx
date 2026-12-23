import type { HelpSection } from "@clearing/content/help";
import { StyleSheet } from "react-native";
import { Card, T } from "@/components";
import { space } from "@/theme";
import { Actions } from "./actions";

/**
 * One number to call right now, on one card. It has to be understood in two seconds, so what to do
 * comes before the button and everything else comes after it, smaller.
 */
export function Urgent({ section }: { section: HelpSection }) {
  const { title, intro, tips: [first, ...rest] = [], resources } = section;
  const lead = resources[0]!;
  return (
    <Card tone="waterWash" style={styles.card}>
      <T as="heading">{title}</T>
      <T as="small">{intro}</T>
      {first ? <T as="strong">{first}</T> : null}
      <Actions actions={lead.actions} urgent />
      {rest.length > 0 && <T as="small">{rest.join(" ")}</T>}
      {lead.note ? <T as="small">{lead.note}</T> : null}
    </Card>
  );
}

const styles = StyleSheet.create({ card: { gap: space.s + 2 } });
