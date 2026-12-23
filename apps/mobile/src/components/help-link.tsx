import { kitWords } from "@clearing/content/kit";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet } from "react-native";
import { radius, size, space, useTheme } from "@/theme";
import { Button } from "./button";
import { Icon } from "./icon";
import { Tap } from "./pressable";
import { T } from "./text";

/**
 * The way to Help, on every screen that asks about distress or danger. Always a quiet button.
 * `need` opens one page of Help: "talk" is someone to talk to, for a heavy evening.
 */
export function HelpLink({ label = kitWords.help, need }: { label?: string; need?: string }) {
  const router = useRouter();
  return (
    <Button
      kind="quiet"
      icon="life-buoy"
      label={label}
      onPress={() => router.push(helpRoute(need))}
    />
  );
}

const helpRoute = (need?: string) => (need ? `/help?need=${need}` : "/help") as Href;

/**
 * At the top of every tab, in the same place, so nobody in trouble has to look for it:
 * <Screen title={…} end={<HelpCorner />}>.
 */
export function HelpCorner() {
  const router = useRouter();
  const { color } = useTheme();
  return (
    <Tap
      onPress={() => router.push(helpRoute())}
      accessibilityLabel={kitWords.help}
      style={styles.corner}
    >
      <Icon name="life-buoy" size={22} color={color.brand} />
      <T as="label" tone="brand">
        {kitWords.help}
      </T>
    </Tap>
  );
}

const styles = StyleSheet.create({
  // Its words line up with the edge of the page. The room to press goes a little past them, and
  // takes nothing from the title's line.
  corner: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    minHeight: size.target,
    marginVertical: -space.m,
    paddingLeft: space.m,
    borderRadius: radius.field,
  },
});
