import { kitWords } from "@clearing/content/kit";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import type { ScrollViewInstance, ViewInstance } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, size, space, useTheme } from "@/theme";
import { Announcer } from "./announce";
import { Button } from "./button";
import { ShowCurrent } from "./current";
import { Fade, useFoot } from "./foot";
import { Reveal, useRevealIn } from "./reveal";
import { Icon } from "./icon";
import { arrive } from "./motion/timing";
import { PlaceContext, usePlace } from "./place";
import { Tap } from "./pressable";
import { isDoubleTap, useChanged } from "./steady";
import { ScrollToTop } from "./step";
import { T } from "./text";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  /**
   * What to press, 8 apart: the main one first, plain words last. They stay in sight under a long
   * list, unless they would take more than a third of the height.
   */
  buttons?: ReactNode;
  /** Off only when the panel has a button of its own that closes it. */
  closeButton?: boolean;
}

/**
 * A panel from the bottom. Closes with the X, Escape, a tap outside, or the way back of the phone
 * or the browser. It closes when they say so: picking something in it is not enough, so give it a
 * button when there is something to pick. Focus goes back to what opened it by itself.
 */
export function Sheet(props: SheetProps) {
  return (
    <PlaceContext value={usePlace(true)}>
      <Panel {...props} />
    </PlaceContext>
  );
}

function Panel({ open, onClose, title, children, buttons, closeButton = true }: SheetProps) {
  const { color, calm } = useTheme();
  useChanged(open);
  const place = useContext(PlaceContext);
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollViewInstance>(null);
  const inside = useRef<ViewInstance>(null);
  const { more, scrolled, measure } = useEdges();
  // What opens in here scrolls this panel, and not the screen behind it.
  const { reveal, onScroll } = useRevealIn(scroller);
  const foot = useFoot();
  // A new step in here scrolls this panel back up, and not the screen behind it.
  const scrollToTop = useCallback(() => scroller.current?.scrollTo({ y: 0, animated: false }), []);
  // A list opens where the current choice is, once. After that it stays where they scroll it.
  const placed = useRef(false);
  const showCurrent = useCallback((node: ViewInstance) => {
    if (placed.current || !inside.current) return;
    placed.current = true;
    node.measureLayout(inside.current, (_x, y, _width, height) =>
      // What comes before it stays in sight: there is more in both directions.
      scroller.current?.scrollTo({ y: Math.max(0, y - 1.5 * height), animated: false }),
    );
  }, []);
  // Browsers start on the first button, and in a <Confirm> that is the one that deletes: a second
  // press of Enter would do it. Start on the title. Phones move into the new panel by themselves.
  // Closed, a browser goes back to what opened it. That can be gone by then.
  useEffect(() => {
    placed.current = false;
    if (!open || Platform.OS !== "web") return;
    const stop = place?.openPanel();
    return () => {
      stop?.();
      place?.closePanel();
    };
  }, [open, place]);

  useBrowserBack(open, onClose);

  const below = Math.max(insets.bottom, space.xl);
  const pressing = buttons ? (
    <View onLayout={foot.onLayout} style={styles.buttons}>
      {buttons}
    </View>
  ) : null;
  return (
    // The shade fades in while the panel rises a little. ("slide" would drag the shade up too.)
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        {/* A shortcut for fingers. Screen readers and keyboards have the buttons. */}
        <View
          onStartShouldSetResponder={() => true}
          onResponderRelease={() => !isDoubleTap() && onClose()}
          style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]}
        />
        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheet, { backgroundColor: color.page }, arrive(calm, { y: 40 })]}
        >
          {/* The title and the way out stay put, also when the list opens half-way down. */}
          <View style={[styles.head, { borderBottomColor: scrolled ? color.line : color.page }]}>
            <T as="title" style={styles.title}>
              {title}
            </T>
            {closeButton && (
              <Tap onPress={onClose} accessibilityLabel={kitWords.close} style={styles.close}>
                <Icon name="x" />
              </Tap>
            )}
          </View>
          <View style={styles.list}>
            <ScrollView
              ref={scroller}
              keyboardShouldPersistTaps="handled"
              scrollEventThrottle={32}
              onScroll={(e) => {
                onScroll(e);
                measure({ at: e.nativeEvent.contentOffset.y });
              }}
              onLayout={(e) => measure({ seen: e.nativeEvent.layout.height })}
              onContentSizeChange={(_width, all) => measure({ all })}
            >
              <View
                ref={inside}
                style={[
                  styles.content,
                  { paddingBottom: pressing && foot.stays ? space.l : below },
                ]}
              >
                {/* The screen behind stays where it is when something opens or changes in here. */}
                <ScrollToTop value={scrollToTop}>
                  <Reveal value={reveal}>
                    <ShowCurrent value={showCurrent}>{children}</ShowCurrent>
                  </Reveal>
                </ScrollToTop>
                {foot.stays ? null : pressing}
              </View>
            </ScrollView>
            {more && <Fade />}
          </View>
          {pressing && foot.stays ? (
            <View style={[styles.stays, { paddingBottom: below }]}>{pressing}</View>
          ) : null}
          {open && <Announcer />}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * The browser's Back closes the panel and stays on the page. It is asked not to go, so there is
 * nothing in the history to put in or take out again. A browser that can't be asked (an older
 * Safari or Firefox) leaves the page as before. Pressed twice in a row it always leaves, and the
 * app's own way back is never held up. For anything that lies over the page: a visitor's page too.
 */
export function useBrowserBack(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const history = Platform.OS === "web" ? (globalThis as Browser).navigation : undefined;
    if (!open || !history) return;
    const stay = (e: Going) => {
      if (e.navigationType !== "traverse" || !e.cancelable || !e.userInitiated) return;
      if (e.destination.index > (history.currentEntry?.index ?? -1)) return;
      e.preventDefault();
      close.current();
    };
    history.addEventListener("navigate", stay);
    return () => history.removeEventListener("navigate", stay);
  }, [open]);
}
interface Going extends Event {
  navigationType: string;
  userInitiated: boolean;
  destination: { index: number };
}
type Hear = (type: "navigate", hear: (e: Going) => void) => void;
interface Browser {
  navigation?: {
    currentEntry: { index: number } | null;
    addEventListener: Hear;
    removeEventListener: Hear;
  };
}

/** Whether there is more of the list past its two edges. */
function useEdges() {
  const [more, setMore] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const part = useRef({ all: 0, seen: 0, at: 0 });
  const measure = useCallback((next: Partial<typeof part.current>) => {
    Object.assign(part.current, next);
    const { all, seen, at } = part.current;
    setMore(all - seen - at > space.xl);
    setScrolled(at > space.xs);
  }, []);
  return { more, scrolled, measure };
}

/**
 * Asks before something that can't be undone. Never used to question keeping or taking a thing.
 * With `danger` the safe answer is the solid button, and deleting is plain red words at the end.
 */
export function Confirm({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  onConfirm,
  cancelLabel = kitWords.goBack,
  danger,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  cancelLabel?: string;
  danger?: boolean;
}) {
  const stay = <Button label={cancelLabel} kind={danger ? "primary" : "quiet"} onPress={onClose} />;
  const go = (
    <Button label={confirmLabel} kind={danger ? "danger" : "primary"} onPress={onConfirm} />
  );
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      closeButton={false}
      buttons={
        <>
          {danger ? stay : go}
          {danger ? go : stay}
        </>
      }
    >
      <T>{body}</T>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "88%",
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },
  list: { flexShrink: 1 },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.s,
    paddingHorizontal: size.margin,
    paddingTop: space.l,
    paddingBottom: space.xs,
    borderBottomWidth: 1,
  },
  title: { flex: 1, paddingTop: 6 },
  close: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    marginRight: -space.m,
  },
  content: { paddingHorizontal: size.margin, gap: space.l, paddingTop: space.s },
  buttons: { gap: space.s },
  stays: { paddingHorizontal: size.margin, paddingTop: space.xs },
});
