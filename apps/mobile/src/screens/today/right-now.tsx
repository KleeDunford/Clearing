import { pauseWords } from "@clearing/content/pause";
import { sortWords } from "@clearing/content/sort";
import { today as words } from "@clearing/content/today";
import { draftOf } from "@clearing/core";
import type { TodayPlan } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Card, Icon, T, Tap } from "@/components";
import type { IconName } from "@/components";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";

type Kind = TodayPlan["helpNow"][number]["kind"];
const ICON: Record<Kind, IconName> = {
  tempted: "shopping-bag",
  sort: "archive",
  stuck: "help-circle",
};

/**
 * Help for this minute: always here, always under the same names, whatever the day looks like.
 * One left half-way says so, and asks there whether to go on or start over.
 */
export function RightNow({ items }: { items: TodayPlan["helpNow"] }) {
  const data = useData();
  const router = useRouter();
  const { color } = useTheme();
  if (!items.length) return null;
  const halfway = {
    tempted: draftOf(data, "pause") !== null && pauseWords.resume.title,
    sort: draftOf(data, "sort") !== null && sortWords.resume.title,
    stuck: false,
  } as const;
  return (
    <View style={styles.wrap}>
      <T as="label" tone="inkSoft" accessibilityRole="header">
        {words.helpNow.title}
      </T>
      <Card tone="wash" style={styles.panel}>
        {items.map(({ kind, route }, i) => {
          const half = halfway[kind];
          const { title, detail } = words.helpNow.items[kind];
          return (
            <Tap
              key={kind}
              onPress={() => router.push(route)}
              accessibilityLabel={half ? `${title}. ${half}` : title}
              accessibilityHint={half ? undefined : detail}
              style={[styles.row, i > 0 && styles.ruled, { borderTopColor: color.line }]}
            >
              <Icon name={ICON[kind]} color={color.brand} />
              <View style={styles.words}>
                <T as="strong">{title}</T>
                {half ? (
                  <T as="small" tone="inkSoft">
                    {half}
                  </T>
                ) : null}
              </View>
              <Icon name="chevron-right" color={color.inkQuiet} />
            </Tap>
          );
        })}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.s },
  panel: { paddingVertical: space.xs, paddingHorizontal: space.l, gap: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 60,
    paddingVertical: space.s,
  },
  ruled: { borderTopWidth: 1 },
  words: { flex: 1, gap: 2 },
});
