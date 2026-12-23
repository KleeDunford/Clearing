import { kitWords } from "@clearing/content/kit";
import type { ReactNode } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, Screen, Tap } from "@/components";
import type { IconName } from "@/components";
import { useChanged } from "@/components/steady";
import { size, space, useTheme } from "@/theme";

/**
 * A page of the book, over the whole screen. The X closes it. The phone's own back button goes one
 * page back when there is one. With a picture at the top, the two buttons lie on the picture.
 */
export function BookPage({
  open,
  onClose,
  onBack,
  hero,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  hero?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { calm } = useTheme();
  useChanged(open);
  const bar = hero ? {} : { back: onBack, onClose };
  return (
    <Modal
      visible={open}
      animationType={calm ? "fade" : "slide"}
      onRequestClose={onBack ?? onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Screen
        {...bar}
        footer={footer}
        hero={
          hero && (
            <View>
              <OnPicture onBack={onBack} onClose={onClose} />
              {hero}
            </View>
          )
        }
      >
        {children}
      </Screen>
    </Modal>
  );
}

/** Back and close as they are in a bar, each on a round piece of paper so they show at any hour. */
function OnPicture({ onBack, onClose }: { onBack?: () => void; onClose: () => void }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { top: top + space.s }]}>
      {onBack ? <Round icon="arrow-left" label={kitWords.back} onPress={onBack} /> : <View />}
      <Round icon="x" label={kitWords.close} onPress={onClose} />
    </View>
  );
}

function Round({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.round, { backgroundColor: color.page }]}
    >
      <Icon name={icon} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    zIndex: 1,
    alignSelf: "center",
    width: "100%",
    maxWidth: size.page + 2 * size.margin,
    paddingHorizontal: space.m,
    flexDirection: "row",
    justifyContent: "space-between",
    pointerEvents: "box-none",
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
