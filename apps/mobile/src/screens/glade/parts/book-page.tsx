import type { ReactNode } from "react";
import { Modal } from "react-native";
import { Screen } from "@/components";
import { useTheme } from "@/theme";

/**
 * A page of the book, over the whole screen. The X closes it. The phone's own back button goes one
 * page back when there is one.
 */
export function BookPage({
  open,
  onClose,
  onBack,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { calm } = useTheme();
  return (
    <Modal
      visible={open}
      animationType={calm ? "fade" : "slide"}
      onRequestClose={onBack ?? onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Screen back={onBack} onClose={onClose} footer={footer}>
        {children}
      </Screen>
    </Modal>
  );
}
