import { settings as words } from "@clearing/content/settings";
import { settingsOf } from "@clearing/core";
import type { Settings, TextSize, ThemeChoice } from "@clearing/core";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Group, Groups, Section, T } from "@/components";
import { useData } from "@/data";
import { dark, font, light, radius, TEXT_SCALE, useTheme } from "@/theme";
import { Rows, SwitchRow } from "./parts/rows";
import { Tiles } from "./parts/tiles";

const { look } = words;

/** Text size, colors, movement and taps. Each one changes the whole app at once. */
export function Look({ change }: { change: (patch: Partial<Settings>) => void }) {
  const settings = settingsOf(useData());
  return (
    <Section title={look.heading}>
      <Groups>
        <Group label={look.size.label}>
          <Tiles
            label={look.size.label}
            options={look.size.options}
            value={settings.textSize}
            onChange={(textSize) => change({ textSize })}
            picture={(size) => <Letters size={size} />}
          />
          <T>{look.size.sample}</T>
        </Group>
        <Group label={look.theme.label}>
          <Tiles
            label={look.theme.label}
            options={look.theme.options}
            value={settings.theme}
            onChange={(theme) => change({ theme })}
            picture={(theme) => <Paper theme={theme} />}
          />
        </Group>
        <Rows>
          <SwitchRow
            {...look.lessMovement}
            on={settings.reduceMotion}
            onChange={(reduceMotion) => change({ reduceMotion })}
          />
          {/* A browser has no taps to give. */}
          {Platform.OS !== "web" && (
            <SwitchRow
              {...look.taps}
              on={settings.haptics}
              onChange={(haptics) => change({ haptics })}
            />
          )}
        </Rows>
      </Groups>
    </Section>
  );
}

/** Two letters at the size they will be, whatever the size is now. */
function Letters({ size }: { size: TextSize }) {
  const { color } = useTheme();
  const fontSize = 25 * TEXT_SCALE[size] ** 1.6;
  return (
    <Text
      maxFontSizeMultiplier={1}
      style={{ fontFamily: font.serif, fontSize, lineHeight: fontSize * 1.2, color: color.ink }}
    >
      Aa
    </Text>
  );
}

/** A slip of paper in each color. The device's own choice is half of each. */
function Paper({ theme }: { theme: ThemeChoice }) {
  const halves = theme === "system" ? [light, dark] : [theme === "dark" ? dark : light];
  const { color } = useTheme();
  return (
    <View style={[styles.paper, { borderColor: color.lineStrong }]}>
      {halves.map((c) => (
        <View key={c.page} style={[styles.half, { backgroundColor: c.page }]}>
          <View style={[styles.line, { backgroundColor: c.ink }]} />
          <View style={[styles.line, styles.short, { backgroundColor: c.brand }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    width: 52,
    height: 38,
    borderWidth: 1,
    borderRadius: radius.field / 2,
    overflow: "hidden",
    flexDirection: "row",
  },
  half: { flex: 1, justifyContent: "center", gap: 6, paddingHorizontal: 7 },
  line: { height: 3, borderRadius: 2 },
  short: { width: "60%" },
});
