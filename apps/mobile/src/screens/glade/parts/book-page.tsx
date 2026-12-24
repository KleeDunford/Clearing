import { kitWords } from "@clearing/content/kit";
import { useContext, useEffect } from "react";
import type { ReactNode } from "react";
import { Modal, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, Screen, Tap, useBrowserBack } from "@/components";
import type { IconName } from "@/components";
import { PlaceContext, usePlace } from "@/components/place";
import { useChanged } from "@/components/steady";
import { size, space, useTheme } from "@/theme";

interface BookPageProps {
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  hero?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * A page of the book, over the whole screen. The X closes it. The way back of the phone or the
 * browser goes one page back when there is one. With a picture at the top, the two buttons lie on
 * the picture. Closed, focus goes back to what opened it, or to the title over where that was.
 */
export function BookPage(props: BookPageProps) {
  return (
    <PlaceContext value={usePlace(true)}>
      <Page {...props} />
    </PlaceContext>
  );
}

function Page({ open, onClose, onBack, hero, footer, children }: BookPageProps) {
  const { calm } = useTheme();
  const place = useContext(PlaceContext);
  useChanged(open);
  // As a <Sheet> does. Phones move into the new page, and out of it, by themselves.
  useEffect(() => {
    if (!open || Platform.OS !== "web") return;
    const stop = place?.openPanel();
    return () => {
      stop?.();
      place?.closePanel();
    };
  }, [open, place]);
  useBrowserBack(open, onBack ?? onClose);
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
