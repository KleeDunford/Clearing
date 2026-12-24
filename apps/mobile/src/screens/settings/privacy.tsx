import { privacy } from "@clearing/content/settings";
import type { PrivacySection } from "@clearing/content/settings";
import { profileOf } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Screen, Section, Sections, T } from "@/components";
import { useData } from "@/data";
import { isSyncConfigured } from "@/services/sync";
import { space, useTheme } from "@/theme";

/** The privacy page. What it says about accounts is left out of a version that has none. */
export function PrivacyScreen() {
  return (
    <Screen title={privacy.title} lede={privacy.lede} back backTo="/settings">
      <Sections>
        {privacy.sections
          .filter((section) => isSyncConfigured || !section.account)
          .map((section) => (
            <Part key={section.heading} section={section} />
          ))}
      </Sections>
      <T as="small" tone="inkQuiet">
        {privacy.updated}
      </T>
    </Screen>
  );
}

function Part({ section }: { section: PrivacySection }) {
  const { color } = useTheme();
  const helping = profileOf(useData()).audience === "supporter";
  const { heading, accountItem } = section;
  const { body = [], items = [], after = [] } = { ...section, ...(helping && section.supporter) };
  const listed = accountItem && isSyncConfigured ? [...items, accountItem] : items;
  return (
    <Section title={heading}>
      {body.map((line) => (
        <T key={line}>{line}</T>
      ))}
      {listed.length > 0 && (
        <View role="list" style={styles.items}>
          {listed.map((line) => (
            <View key={line} role="listitem" style={styles.item}>
              <T aria-hidden style={{ color: color.brand }}>
                •
              </T>
              <T style={styles.words}>{line}</T>
            </View>
          ))}
        </View>
      )}
      {after.map((line) => (
        <T key={line}>{line}</T>
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  items: { gap: space.s },
  item: { flexDirection: "row", gap: space.m },
  words: { flex: 1 },
});
