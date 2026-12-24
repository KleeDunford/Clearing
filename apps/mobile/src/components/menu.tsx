import { kitWords } from "@clearing/content/kit";
import { profileOf } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { createContext, useContext, useLayoutEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useData } from "@/data";
import { radius, size, space, useTheme, useWide } from "@/theme";
import { forgetPress } from "./place";
import { Tap } from "./pressable";
import { useGroupKeys } from "./roving";
import { TabIcon, TABS, useTabNames } from "./tab-bar";
import type { TabName } from "./tab-bar";
import { T } from "./text";

/**
 * The menu of a tablet and a computer: the tabs, across the bottom from 700 px and down the left
 * side from 1024. It is there on the tabs and on every page opened from them. A step of a flow lies
 * on its own sheet of paper, without it. A phone has the menu on its tabs, and nowhere else.
 */
export function Menu({ current, onPress }: { current?: TabName; onPress: (tab: TabName) => void }) {
  const { color } = useTheme();
  const { desk } = useWide();
  const insets = useSafeAreaInsets();
  const group = useGroupKeys();
  const tabs = useTabs();
  const names = useTabNames(tabs.map((tab) => tab.name));
  return (
    <View
      ref={group}
      role="navigation"
      accessibilityLabel={kitWords.mainPages}
      style={[
        { backgroundColor: color.card, borderColor: color.line },
        desk
          ? [styles.side, { paddingTop: insets.top + space.xl, paddingLeft: insets.left + space.m }]
          : [styles.foot, { paddingBottom: insets.bottom }],
      ]}
    >
      <View role="tablist" style={desk ? undefined : styles.row}>
        {tabs.map(({ name, title, icon }) => {
          const on = name === current;
          return (
            <Tap
              key={name}
              onPress={() => onPress(name)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              aria-selected={on}
              accessibilityLabel={title}
              style={
                desk
                  ? [styles.down, on && { backgroundColor: color.brandWash }]
                  : [
                      styles.across,
                      names.beside && styles.beside,
                      { minHeight: names.bar, flex: names.share(name, on) },
                    ]
              }
            >
              <TabIcon name={icon} color={on ? color.brand : color.inkQuiet} />
              <T
                as="label"
                tone={on ? "brand" : "inkQuiet"}
                numberOfLines={1}
                allowFontScaling={false}
                style={{ fontSize: names.size, lineHeight: names.size + 5, letterSpacing: 0 }}
              >
                {title}
              </T>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

/** Somebody who came for another person has two of the five. */
export function useTabs() {
  const supporter = profileOf(useData()).audience === "supporter";
  return TABS.filter((tab) => !supporter || tab.supporter);
}

/** The tab they were on last. A page opened from it says so in the menu. */
let last: TabName | undefined;
export const rememberTab = (tab: TabName) => void (last = tab);

/** The menu beside a page that isn't a tab. */
export function PageMenu() {
  const router = useRouter();
  const [current] = useState(() => last);
  // The tabs are at the bottom of the stack. Pushed, they would come a second time.
  const open = (tab: TabName) => {
    forgetPress();
    router.dismissTo((tab === "index" ? "/" : `/${tab}`) as Href);
  };
  return <Menu current={current} onPress={open} />;
}

/** Tells the page round it whether it has the menu. Null where there is none to have. */
export const MenuContext = createContext<((shown: boolean) => void) | null>(null);

/** A phone on its side is as wide as a tablet, and has no height to give away. */
const HEIGHT = 560;
/** For <Page>: there is a menu once the first questions are done. */
export function useHasMenu() {
  const { wide } = useWide();
  const { height } = useWindowDimensions();
  return profileOf(useData()).onrampDoneAt !== null && wide && height >= HEIGHT;
}

/** For <Screen>: asks for the menu, and says whether it is there. */
export function useMenu(wanted: boolean): boolean {
  const show = useContext(MenuContext);
  const shown = !!show && wanted;
  useLayoutEffect(() => {
    show?.(shown);
  }, [show, shown]);
  return shown;
}

const styles = StyleSheet.create({
  side: { width: size.side, paddingHorizontal: space.m, borderRightWidth: 1 },
  foot: { borderTopWidth: 1 },
  row: { flexDirection: "row" },
  down: {
    minHeight: 52,
    marginBottom: space.xs,
    borderRadius: radius.field,
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    paddingHorizontal: space.m,
  },
  across: { alignItems: "center", justifyContent: "center", gap: 1 },
  beside: { flexDirection: "row", gap: space.s },
});
