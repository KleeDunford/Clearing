import { kitWords } from "@clearing/content/kit";
import { useCallback, useContext, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, size, space, useTheme } from "@/theme";
import { Announcer } from "./announce";
import { Button } from "./button";
import { Reveal } from "./reveal";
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
  children: ReactNode;
  /** Off only when the panel has a button of its own that closes it. */
  closeButton?: boolean;
}

/** A panel from the bottom. Closes with the X, the back gesture, or a tap outside. */
export function Sheet(props: SheetProps) {
  return (
    <PlaceContext value={usePlace(true)}>
      <Panel {...props} />
    </PlaceContext>
  );
}

function Panel({ open, onClose, title, children, closeButton = true }: SheetProps) {
  const { color, calm } = useTheme();
  useChanged(open);
  const place = useContext(PlaceContext);
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollViewInstance>(null);
  // A new step in here scrolls this panel back up, and not the screen behind it.
  const scrollToTop = useCallback(() => scroller.current?.scrollTo({ y: 0, animated: false }), []);
  // Browsers start on the first button, and in a <Confirm> that is the one that deletes: a second
  // press of Enter would do it. Start on the title. Phones move into the new panel by themselves.
  // Closed, a browser goes back to what opened it. That can be gone by then.
  useEffect(() => {
    if (!open || Platform.OS !== "web") return;
    const stop = place?.arrive("page", undefined, 0);
    return () => {
      stop?.();
      place?.closePanel();
    };
  }, [open, place]);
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
          style={[
            styles.sheet,
            { backgroundColor: color.page, paddingBottom: Math.max(insets.bottom, space.xl) },
            arrive(calm, { y: 40 }),
          ]}
        >
          <ScrollView
            ref={scroller}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.head}>
              <T as="title" style={styles.title}>
                {title}
              </T>
              {closeButton && (
                <Tap onPress={onClose} accessibilityLabel={kitWords.close} style={styles.close}>
                  <Icon name="x" />
                </Tap>
              )}
            </View>
            {/* The screen behind stays where it is when something opens or changes in here. */}
            <ScrollToTop value={scrollToTop}>
              <Reveal value={null}>{children}</Reveal>
            </ScrollToTop>
          </ScrollView>
          {open && <Announcer />}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Asks before something that can't be undone. Never used to question keeping or taking a thing. */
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
  return (
    <Sheet open={open} onClose={onClose} title={title} closeButton={false}>
      <T>{body}</T>
      <Button label={confirmLabel} kind={danger ? "danger" : "primary"} onPress={onConfirm} />
      <Button label={cancelLabel} kind="secondary" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "88%",
    width: "100%",
    maxWidth: size.page + 48,
    alignSelf: "center",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  head: { flexDirection: "row", alignItems: "flex-start", gap: space.s },
  title: { flex: 1, paddingTop: 6 },
  close: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    marginRight: -space.m,
  },
  content: {
    paddingHorizontal: space.xl,
    gap: space.l,
    paddingTop: space.l + 2,
    paddingBottom: space.s,
  },
});
