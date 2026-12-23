import { kitWords } from "@clearing/content/kit";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, size, space, useTheme } from "@/theme";
import { Button } from "./button";
import { Reveal } from "./reveal";
import { Icon } from "./icon";
import { Tap } from "./pressable";
import { T } from "./text";

/** A panel from the bottom. Closes with the X, the back gesture, or a tap outside. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  closeButton = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Off only when the panel has a button of its own that closes it. */
  closeButton?: boolean;
}) {
  const { color, calm } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      animationType={calm ? "fade" : "slide"}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.fill}
      >
        {/* A shortcut for fingers. Screen readers and keyboards have the buttons. */}
        <View
          onStartShouldSetResponder={() => true}
          onResponderRelease={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: color.page, paddingBottom: Math.max(insets.bottom, space.xl) },
          ]}
        >
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
            {/* The screen behind stays where it is when something opens in here. */}
            <Reveal value={null}>{children}</Reveal>
          </ScrollView>
        </View>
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
