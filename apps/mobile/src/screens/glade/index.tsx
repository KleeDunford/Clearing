import { glade } from "@clearing/content/glade";
import type { ThingId, VisitorName } from "@clearing/core";
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, T } from "@/components";
import { size, space, useTheme } from "@/theme";
import { ListenPage } from "./listen-page";
import { GladePicture } from "./picture/glade-picture";
import { isDark, pictureSize } from "./picture/places";
import { SeedsPage } from "./seeds-page";
import { SpotRow } from "./spot-row";
import { StoryPage, StoryShelf } from "./stories";
import { OpenSpotSheet, ThingSheet } from "./thing-sheet";
import { useGlade } from "./use-glade";
import { WhoIsHere } from "./who-is-here";

type Over =
  | { kind: "visit"; id: string }
  | { kind: "thing"; id: ThingId }
  | { kind: "spot" }
  | { kind: "seeds" }
  | { kind: "story"; id: VisitorName };

/**
 * The clearing: a window into the wood, who is there tonight, and a few quiet things below it.
 * `?listen=<visit id>` opens on that visitor's words. It is asked for once, so it is taken off
 * again: coming back to the clearing later is coming back to the clearing.
 */
export function GladeScreen() {
  const { color, calm, textScale } = useTheme();
  const focused = useIsFocused();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const { today, view, waiting, stories, phase, first, canLookBack } = useGlade();

  // One thing at a time lies over the glade. It is numbered so that each one starts fresh, and it
  // stays while it slides away.
  const [over, setOver] = useState<{ n: number; open: boolean; what: Over } | null>(null);
  const show = useCallback(
    (what: Over) => setOver((o) => ({ n: (o?.n ?? 0) + 1, open: true, what })),
    [],
  );
  const close = useCallback(() => setOver((o) => o && { ...o, open: false }), []);
  const onVisit = useCallback((id: string) => show({ kind: "visit", id }), [show]);
  const onThing = useCallback((id: ThingId) => show({ kind: "thing", id }), [show]);
  const onOpenSpot = useCallback(() => show({ kind: "spot" }), [show]);

  const { listen } = useLocalSearchParams<{ listen?: string }>();
  useFocusEffect(
    useCallback(() => {
      if (!listen) return;
      onVisit(listen);
      router.setParams({ listen: undefined });
    }, [listen, onVisit, router]),
  );

  /** What was planted, set out or opened a moment ago, in place of the line about the spring. */
  const [news, setNews] = useState<string | null>(null);
  useFocusEffect(useCallback(() => () => setNews(null), []));
  const done = (line: string) => {
    setNews(line);
    close();
    // Once the page has slid away: a browser gives the focus back to its button first, and would
    // stop on the way up.
    setTimeout(() => scroller.current?.scrollTo({ y: 0, animated: !calm }), 400);
  };

  const picture = pictureSize(
    { width: window.width, height: window.height - insets.bottom - TAB_BAR },
    textScale,
    first,
  );
  const says = first ? glade.nobodyYet : glade.spring[view.spring];
  const what = over?.what;
  const page = { open: !!over?.open, onClose: close };
  const story = what?.kind === "story" && stories.find((s) => s.visitorId === what.id);
  const covered = page.open && what?.kind !== "thing" && what?.kind !== "spot";

  return (
    <View style={[styles.page, { backgroundColor: color.page }]}>
      {focused && !covered && <StatusBar style={isDark(phase) ? "light" : "dark"} />}
      <ScrollView ref={scroller} contentContainerStyle={styles.scroll}>
        <GladePicture
          {...picture}
          framed={picture.width < window.width}
          phase={phase}
          view={view}
          waiting={waiting}
          calm={calm}
          awake={focused}
          onVisit={onVisit}
          onThing={onThing}
          onOpenSpot={onOpenSpot}
        />
        <View style={styles.words}>
          <View style={styles.top}>
            <T as="title">{glade.title}</T>
            <T tone="inkSoft" accessibilityLiveRegion="polite">
              {news ?? says}
            </T>
          </View>
          {canLookBack && !waiting.length && (
            <Button label={glade.lookBack} onPress={() => router.push(`/reflect/${today}`)} />
          )}
          {!first && <WhoIsHere here={view.here} waiting={waiting} onListen={onVisit} />}
          {!first && (
            <>
              <View style={styles.part}>
                <T as="heading">{glade.spots.title}</T>
                <T tone="inkSoft">{glade.spots.count(view.openSpots)}</T>
                <SpotRow spots={view.spots} onThing={onThing} onOpenSpot={onOpenSpot} />
              </View>
              <View style={styles.part}>
                <T as="heading">{glade.seeds.title}</T>
                <T tone="inkSoft">{glade.seeds.have(view.seeds)}</T>
                <Button
                  kind="secondary"
                  label={glade.seeds.open}
                  onPress={() => show({ kind: "seeds" })}
                />
              </View>
              <View style={styles.part}>
                <T as="heading">{glade.stories.title}</T>
                <T tone="inkSoft">{stories.length ? glade.stories.line : glade.stories.empty}</T>
                <StoryShelf stories={stories} onOpen={(id) => show({ kind: "story", id })} />
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {what?.kind === "visit" && (
        <ListenPage key={over!.n} {...page} first={what.id} here={view.here} waiting={waiting} />
      )}
      {what?.kind === "thing" && (
        <ThingSheet key={over!.n} {...page} thingId={what.id} view={view} />
      )}
      {what?.kind === "spot" && <OpenSpotSheet key={over!.n} {...page} />}
      {what?.kind === "seeds" && <SeedsPage key={over!.n} {...page} view={view} onDone={done} />}
      {story && <StoryPage key={over!.n} {...page} story={story} />}
    </View>
  );
}

/** The height of the tab bar: see app/(tabs)/_layout. */
const TAB_BAR = 64;

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: { alignItems: "center", paddingBottom: space.xxl },
  words: {
    width: "100%",
    maxWidth: size.page + 2 * (space.xl - 2),
    paddingHorizontal: space.xl - 2,
    gap: space.xl,
  },
  top: { gap: space.xs, paddingTop: space.s },
  part: { gap: space.m, paddingTop: space.m },
});
