import { helpScreen } from "@clearing/content/help";
import type { HelpSection } from "@clearing/content/help";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Card, More, T } from "@/components";
import { space } from "@/theme";
import { Actions } from "./actions";

/**
 * One number to call right now, on one card. It has to be understood in two seconds, so it holds
 * what to do and the number. What helps on the phone itself is folded under it.
 */
export function Urgent({ section, children }: { section: HelpSection; children?: ReactNode }) {
  const { title, intro, short, tips: [first, ...rest] = [], resources } = section;
  const lead = resources[0]!;
  return (
    <Card tone="waterWash" style={styles.card}>
      <T as="heading">{title}</T>
      {first ? <T as="strong">{first}</T> : <T>{intro}</T>}
      <Actions actions={lead.actions} urgent />
      {short ? <T as="small">{short}</T> : null}
      {children}
      {first ? (
        <More label={helpScreen.sayWhat}>
          <View style={styles.more}>
            {[intro, ...rest, lead.note].map((line) => line && <T key={line}>{line}</T>)}
          </View>
        </More>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s, paddingVertical: space.l },
  more: { gap: space.s, paddingBottom: space.xs },
});
