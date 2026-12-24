import { glade, springLine } from "@clearing/content/glade";
import type { ThingId, VisitorName } from "@clearing/core";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Corner, Line, Lines, Section, Sections, T } from "@/components";
import { useData } from "@/data";
import { size, space, useDrawing, useTheme } from "@/theme";
import { isThing, isVisitor } from "./art/characters";
import { Packet } from "./art/packet";
import { ListenPage } from "./listen-page";
import { GladePicture } from "./picture/glade-picture";
import { isDark, pictureSize } from "./picture/places";
import { kindsNow, SomethingPage } from "./something-page";
import { SpotRow } from "./spot-row";
import { StoryPage, StoryShelf } from "./stories";
import { ThingSheet } from "./thing-sheet";
import { useGlade } from "./use-glade";
import { AlsoHere, Leading } from "./who-is-here";

type Over =
  | { kind: "visit"; id: string }
  | { kind: "thing"; id: ThingId }
  | { kind: "something" }
  | { kind: "story"; id: VisitorName };

/** The woods: a window into them, who is there tonight, and a few quiet things below it. */
export function GladeScreen() {
  const { color, calm, textScale } = useTheme();
  const focused = useIsFocused();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const data = useData();
  const { today, view, waiting, stories, note, phase, first, canLookBack } = useGlade();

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
  const says = first ? glade.nobodyYet : springLine(view.spring, today);
  const what = over?.what;
  const page = { open: !!over?.open, onClose: close };
  const story = what?.kind === "story" && stories.find((s) => s.visitorId === what.id);
  const { row } = useDrawing();
  const hasNote = note && isVisitor(note.visitorId) && isThing(note.thingId);
  /** What they can do for the woods now, if anything. Not before somebody has come. */
  const kinds = first ? [] : kindsNow(data, today);
  const things = view.spots.some((id) => id !== null);
  const lead = view.here.find((visit) => visit.id === waiting[0]);
  const covered = page.open && what?.kind !== "thing";

  return (
    <View style={[styles.page, { backgroundColor: color.page }]}>
      {focused && !covered && <StatusBar style={isDark(phase) ? "light" : "dark"} />}
      <ScrollView ref={scroller} contentContainerStyle={styles.scroll}>
        <Corner onPicture />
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
          {lead && <Leading visit={lead} onPress={() => onVisit(lead.id)} />}
          {(view.here.length > (lead ? 1 : 0) || hasNote || kinds.length > 0) && (
            <Lines>
              {view.here
                .filter((visit) => visit !== lead)
                .map((visit) => (
                  <AlsoHere
                    key={visit.id}
                    visit={visit}
                    waits={waiting.includes(visit.id)}
                    onPress={() => onVisit(visit.id)}
                  />
                ))}
              {hasNote && (
                <Line
                  spot="letter"
                  title={glade.thankYous.come(note.visitorId)}
                  detail={glade.thankYous.about(note.thingId)}
                  onPress={() => router.push("/notebook/thankYous")}
                />
              )}
              {kinds.length > 0 && (
                <Line
                  art={<Packet size={row} />}
                  title={glade.something.title}
                  detail={glade.something.now(kinds)}
                  onPress={() => show({ kind: "something" })}
                />
              )}
            </Lines>
          )}
          {!first && (
            <Sections>
              {things && (
                <Section title={glade.spots.title} note={glade.spots.line}>
                  <SpotRow spots={view.spots} onThing={onThing} />
                </Section>
              )}
              {stories.length > 0 && (
                <Section title={glade.stories.title}>
                  <StoryShelf stories={stories} onOpen={(id) => show({ kind: "story", id })} />
                </Section>
              )}
            </Sections>
          )}
        </View>
      </ScrollView>

      {what?.kind === "visit" && (
        <ListenPage key={over!.n} {...page} first={what.id} here={view.here} waiting={waiting} />
      )}
      {what?.kind === "thing" && (
        <ThingSheet key={over!.n} {...page} thingId={what.id} view={view} />
      )}
      {what?.kind === "something" && <SomethingPage key={over!.n} {...page} onDone={done} />}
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
});
