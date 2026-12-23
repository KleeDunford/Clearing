import { kitWords } from "@clearing/content/kit";
import { today as words } from "@clearing/content/today";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import type { IconName } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { useRoom } from "./use-room";

/** At the top of the page on every day, so nobody in trouble has to look for it. */
export function HelpCorner() {
  const router = useRouter();
  const { color } = useTheme();
  return (
    <Tap
      onPress={() => router.push("/help")}
      accessibilityLabel={kitWords.help}
      style={[styles.link, styles.corner]}
    >
      <Icon name="life-buoy" size={22} color={color.brand} />
      <T as="label" tone="brand">
        {words.help}
      </T>
    </Tap>
  );
}

const LINKS = [
  { label: words.links.tools, icon: "grid", route: "/tools" },
  { label: words.links.settings, icon: "settings", route: "/settings" },
] as const satisfies { label: string; icon: IconName; route: string }[];

/** The foot of the page: everything else there is. */
export function Links() {
  const router = useRouter();
  const { color } = useTheme();
  // Side by side while the words fit on a line, one under the other when they don't.
  const across = useRoom().width >= 300;
  return (
    <View style={[styles.links, across && styles.across, { borderTopColor: color.line }]}>
      {LINKS.map(({ label, icon, route }) => (
        <Tap
          key={label}
          onPress={() => router.push(route)}
          accessibilityLabel={label}
          style={styles.link}
        >
          <Icon name={icon} size={22} color={color.brand} />
          <T as="label" tone="brand">
            {label}
          </T>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  links: { borderTopWidth: 1, paddingTop: space.m },
  across: { flexDirection: "row", justifyContent: "space-between" },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    minHeight: 56,
    borderRadius: radius.field,
  },
  // Its words line up with the edge of the page. The room to press goes a little past them.
  corner: { minHeight: 48, marginVertical: -space.m, paddingLeft: space.m },
});
