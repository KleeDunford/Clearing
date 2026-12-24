import { kitWords } from "@clearing/content/kit";
import { useIsFocused, useNavigation } from "expo-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useWide } from "@/theme";
import { PAGE_WAIT, setPageTitle } from "./focus";
import { OnTab } from "./help-link";
import { MenuContext, PageMenu, useHasMenu } from "./menu";
import { forgetPress, hasActed, PlaceContext, usePlace } from "./place";

/**
 * One page of the app: a route, or a tab. It goes round every one of them (`screenLayout` in the
 * layouts), so a screen has none of this to do.
 *
 * - Coming here puts focus on the page's title. Coming back puts it on what they left by.
 * - The browser's tab and history get the page's name: what its <Screen> gives as `pageTitle`, or
 *   else `name`, or else its title.
 * - People can jump to it, past the tabs, and a page behind another one can't be read or reached.
 * - On a wide window the menu stays beside a page that isn't a step of something.
 */
export function Page({
  name,
  tab = false,
  children,
}: {
  name?: string;
  /** One of the five tabs. */
  tab?: boolean;
  children: ReactNode;
}) {
  const place = usePlace();
  const here = useIsFocused();
  const navigation = useNavigation();
  const left = useRef(place.wayOut);

  // Choosing a tab is not coming back, and nor is choosing the one they are on.
  useEffect(() => {
    // The type knows only the events that every kind of page has.
    const tabs = navigation as unknown as { addListener(e: "tabPress", f: () => void): () => void };
    return tabs.addListener("tabPress", () => {
      forgetPress();
      left.current = null;
      if (place.here) place.arrive("page");
    });
  }, [navigation, place]);

  useEffect(() => {
    if (!here) return;
    const stop = hasActed()
      ? place.arrive("page", place.wayBack(left.current), PAGE_WAIT)
      : undefined;
    const go = place.come();
    return () => {
      stop?.();
      go();
      left.current = place.wayOut;
    };
  }, [here, place]);

  useLayoutEffect(() => {
    if (!here) return;
    return place.hearName((title, given) =>
      setPageTitle(kitWords.pageTitle(given ?? name ?? title)),
    );
  }, [here, name, place]);

  const hasMenu = useHasMenu() && !tab;
  const { desk } = useWide();
  const [wanted, setWanted] = useState(false);
  const menu = hasMenu && wanted;
  const web = Platform.OS === "web";
  return (
    // What is behind stays laid out, so it is where they left it. Browsers that don't know
    // `inert`, which the tabs rely on, would still read it out.
    <View
      style={[
        styles.page,
        menu && desk && styles.row,
        web && ({ visibility: here ? "visible" : "hidden" } as object),
      ]}
    >
      {menu && desk ? <PageMenu key="side" /> : null}
      <View role={web ? "main" : undefined} style={styles.page} key="page">
        <PlaceContext value={place}>
          <MenuContext value={hasMenu ? setWanted : null}>
            <OnTab value={tab}>{children}</OnTab>
          </MenuContext>
        </PlaceContext>
      </View>
      {menu && !desk ? <PageMenu key="foot" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ page: { flex: 1 }, row: { flexDirection: "row" } });
