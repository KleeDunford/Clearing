import { kitWords } from "@clearing/content/kit";
import { BottomTabBar } from "expo-router/js-tabs";
import type { ComponentProps } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import type { ViewStyle } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { size, useRoom, useTheme, useWide } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { useGroupKeys } from "./roving";

/**
 * The bar with the tabs of a phone. (A wider window: menu.tsx.) In a browser it is a place that people can jump to, and one stop for the
 * Tab key. The arrows move along it. Enter or the space bar opens a tab.
 */
export function TabBar(props: ComponentProps<typeof BottomTabBar>) {
  const group = useGroupKeys();
  const bar = <BottomTabBar {...props} />;
  if (Platform.OS !== "web") return bar;
  return (
    <View
      ref={group}
      role="navigation"
      accessibilityLabel={kitWords.mainPages}
      style={styles.round}
    >
      {bar}
    </View>
  );
}

/**
 * How wide each name is, as a part of the size of its letters. Measured in the app's own font, so a
 * changed name needs a new number.
 */
const NAMES = { index: 2.97, learn: 2.7, rooms: 3.38, notebook: 4.96, glade: 3.48 };
export type TabName = keyof typeof NAMES;

interface Tab {
  name: TabName;
  title: string;
  icon: TabSign;
  /** Also for somebody who came for another person. */
  supporter: boolean;
}
export const TABS: Tab[] = [
  { name: "index", title: kitWords.tabs.today, icon: "sun", supporter: true },
  { name: "learn", title: kitWords.tabs.learn, icon: "book-open", supporter: true },
  { name: "rooms", title: kitWords.tabs.rooms, icon: "home", supporter: false },
  { name: "notebook", title: kitWords.tabs.notebook, icon: "notebook", supporter: false },
  { name: "glade", title: kitWords.tabs.glade, icon: "woods", supporter: false },
];

/** Between two names, so that they don't read as one line, and the least on a small phone. */
const APART = 18;
const CLOSE = 8;
/** An icon and the gap after it, where the name stands beside it. */
const ICON = 26 + 8;
/** The usual size of a name, and the least. Below that only the page they are on is named. */
const USUAL = 16;
const LEAST = 15;
/** Under this height the bar gives some of its own back to the page. */
const LOW = 480;

/**
 * The names under the icons, as large as this window and the text size allow, and never cut short.
 * Each tab is as wide as its name needs: "Notebook" is almost twice "Learn", and five equal parts
 * would leave the short names room that the long ones lack.
 */
export function useTabNames(tabs: readonly TabName[]) {
  const { scale } = useRoom();
  const { desk } = useWide();
  const { width, height } = useWindowDimensions();
  const low = height < LOW;
  const beside = desk || low;
  const letters = tabs.reduce((sum, tab) => sum + NAMES[tab], 0);
  const free = (apart: number) => width - tabs.length * (apart + (low ? ICON : 0));
  // On a wide screen they are down the side, and the longest one has to fit.
  const fits = desk
    ? (size.side - 100) / Math.max(...tabs.map((tab) => NAMES[tab]))
    : free(CLOSE) / letters;
  const good = desk ? fits : free(APART) / letters;
  const wanted = Math.max(LEAST, Math.min(USUAL * scale, Math.floor(good * 2) / 2));
  const named = fits >= LEAST;
  const across = (tab: TabName) => Math.ceil(NAMES[tab] * wanted) + 2;
  return {
    size: wanted,
    /** Whether all of them have their names. */
    named,
    /** The room each name needs. */
    across,
    /** What each tab gets of the width of the bar. */
    share: (tab: TabName, here: boolean) =>
      named ? across(tab) + CLOSE + (low ? ICON : 0) : here ? 1.6 : 1,
    beside,
    /** How tall the bar is. */
    bar: low ? 48 : height < 600 ? 56 : 64,
  };
}

/** Feather has books, which are for Learn, and no trees. A notebook has rings and lines. */
export type TabSign = IconName | "notebook" | "woods";
export function TabIcon({ name, color }: { name: TabSign; color: string }) {
  const { textScale } = useTheme();
  if (name !== "notebook" && name !== "woods") return <Icon name={name} size={26} color={color} />;
  const side = Math.round(26 * Math.min(textScale, 1.15));
  return (
    <Svg width={side} height={side} viewBox="0 0 24 24" aria-hidden accessible={false}>
      {name === "notebook" ? (
        <>
          <Rect x={5} y={2.5} width={15} height={19} rx={2.2} fill="none" {...ink(color)} />
          <Path d="M3 7.2h4M3 12h4M3 16.8h4M11 8h5M11 12h5" fill="none" {...ink(color)} />
        </>
      ) : (
        <Path d={TREES} fill="none" {...ink(color)} />
      )}
    </Svg>
  );
}
/** A tall tree in front of a small one. */
const TREES =
  "M9 21.5v-9M9 2.5C5.4 2.5 3 5.5 3 9s2.4 5.8 6 5.8 6-2.3 6-5.8-2.4-6.5-6-6.5zM9 11.6l2.4-2.3" +
  "M18 21.5v-6M17.6 8.6c2.2.2 3.6 2 3.6 4.1 0 1.8-1.2 3.2-3.4 3.2";
const ink = (color: string) => ({
  stroke: color,
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

const styles = StyleSheet.create({
  // The bar fills this both ways, across the bottom of a phone or down the side of a wide screen.
  round: { display: "grid", alignContent: "stretch" } as object as ViewStyle,
});
