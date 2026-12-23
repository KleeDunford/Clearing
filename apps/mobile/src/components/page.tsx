import { kitWords } from "@clearing/content/kit";
import { useIsFocused, useNavigation } from "expo-router";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { PAGE_WAIT, setPageTitle } from "./focus";
import { forgetPress, hasActed, PlaceContext, usePlace } from "./place";

/**
 * One page of the app: a route, or a tab. It goes round every one of them (`screenLayout` in the
 * layouts), so a screen has none of this to do.
 *
 * - Coming here puts focus on the page's title. Coming back puts it on what they left by.
 * - The browser's tab and history get the page's name: its title, or `name`.
 * - People can jump to it, past the tabs, and a page behind another one can't be read or reached.
 */
export function Page({ name, children }: { name?: string; children: ReactNode }) {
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
    return place.hearName((words) => setPageTitle(kitWords.pageTitle(name ?? words)));
  }, [here, name, place]);

  const page = <PlaceContext value={place}>{children}</PlaceContext>;
  if (Platform.OS !== "web") return page;
  return (
    // What is behind stays laid out, so it is where they left it. Browsers that don't know
    // `inert`, which the tabs rely on, would still read it out.
    <View role="main" style={{ flex: 1, visibility: here ? "visible" : "hidden" } as object}>
      {page}
    </View>
  );
}
