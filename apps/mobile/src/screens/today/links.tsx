import { today as words } from "@clearing/content/today";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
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
  const { color } = useTheme();
  return (
    <View style={[styles.links, { borderTopColor: color.line }]}>
      {LINKS.map(({ label, icon, route }) => (
        <Tap
          key={label}
          onPress={() => router.push(route)}
          accessibilityLabel={label}
          style={styles.link}
        >
          <Icon name={icon} color={color.brand} />
          <T as="label" tone="brand" center>
            {label}
          </T>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  links: { flexDirection: "row", borderTopWidth: 1, paddingTop: space.m },
  // As wide as its words ask for, so none of them wraps before it has to.
  link: {
    flexGrow: 1,
    flexShrink: 1,
    alignItems: "center",
    gap: space.xs,
    borderRadius: radius.field,
    paddingVertical: space.m,
    paddingHorizontal: space.xs,
  },
});
