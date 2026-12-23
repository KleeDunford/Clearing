import { today as words } from "@clearing/content/today";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import type { IconName } from "@/components";
import { radius, space, useTheme } from "@/theme";

const { tools, help, settings } = words.links;
const LINKS: { label: string; icon: IconName; route: Href }[] = [
  { label: tools, icon: "grid", route: "/tools" },
  { label: help, icon: "life-buoy", route: "/help" },
  { label: settings, icon: "settings", route: "/settings" },
];

/** The foot of the page: everything else there is. */
export function Links() {
  const router = useRouter();
  const { color, textScale } = useTheme();
  // Side by side while the words fit on a line, one under the other when they don't.
  const across = useWindowDimensions().width / textScale >= 350;
  return (
    <View style={[styles.links, across && styles.across, { borderTopColor: color.line }]}>
      {LINKS.map(({ label, icon, route }) => (
        <Tap
          key={label}
          onPress={() => router.push(route)}
          accessibilityLabel={label}
          style={[styles.link, across && styles.linkAcross]}
        >
          <Icon name={icon} color={color.brand} />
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
  across: { flexDirection: "row" },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 56,
    borderRadius: radius.field,
  },
  // As wide as its words ask for, so none of them wraps before it has to.
  linkAcross: {
    flexDirection: "column",
    flexGrow: 1,
    gap: space.xs,
    paddingVertical: space.m,
    paddingHorizontal: space.xs,
  },
});
