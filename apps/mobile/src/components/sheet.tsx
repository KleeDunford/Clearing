import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { size, space, useTheme } from "@/theme";
import { Button } from "./button";
import { T } from "./text";

/** A panel from the bottom. Closes with the button, the back gesture, or a tap outside. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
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
      <View style={styles.fill}>
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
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
            <T as="title">{title}</T>
            {children}
          </ScrollView>
        </View>
      </View>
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
  cancelLabel = "Go back",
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
    <Sheet open={open} onClose={onClose} title={title}>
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
    paddingTop: space.xl,
  },
  content: { paddingHorizontal: space.xl, gap: space.l, paddingBottom: space.s },
});
