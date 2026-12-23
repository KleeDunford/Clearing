import { learnWords } from "@clearing/content/learn";
import type { Audience } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { space, useTheme } from "@/theme";

/** Quiet ways to what they've written and to the thoughts that help. */
export function MoreToRead({ audience }: { audience: Audience }) {
  const router = useRouter();
  const { color } = useTheme();
  const { more } = learnWords;
  return (
    <View style={styles.wrap}>
      <T as="heading">{more.title}</T>
      <View>
        {more[audience].map((link, i) => (
          <Tap
            key={link.route}
            onPress={() => router.navigate(link.route as Href)}
            accessibilityLabel={`${link.title}. ${link.detail}`}
            style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: color.line }]}
          >
            <View style={styles.words}>
              <T as="strong">{link.title}</T>
              <T as="small" tone="inkSoft">
                {link.detail}
              </T>
            </View>
            <Icon name="chevron-right" color={color.inkQuiet} />
          </Tap>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs, marginTop: space.l },
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m },
  words: { flex: 1 },
});
