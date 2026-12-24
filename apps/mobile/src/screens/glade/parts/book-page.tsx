import { kitWords } from "@clearing/content/kit";
import { useIsFocused } from "expo-router";
import { useContext, useEffect } from "react";
import type { ReactNode } from "react";
import { Modal, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, Screen, Tap } from "@/components";
import { HelpSign, OnTab } from "@/components/help-link";
import { PlaceContext, usePlace } from "@/components/place";
import { useChanged } from "@/components/steady";
import { useWayBack } from "@/components/way-back";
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
 * browser goes one page back when there is one. With a picture at the top, the buttons lie on the
 * picture and stay in sight below it. Help opens over it, and afterwards it is there again. Closed,
 * focus goes back to what opened it, or to the title over where that was.
 */
export function BookPage(props: BookPageProps) {
  // It opens from a tab, and is laid out as the page of its own that it is.
  return (
    <OnTab value={false}>
      <PlaceContext value={usePlace(true)}>
        <Page {...props} />
      </PlaceContext>
    </OnTab>
  );
}

function Page({ open: wanted, onClose, onBack, hero, footer, children }: BookPageProps) {
  const { calm } = useTheme();
  // It lies over everything, also over a page that is opened from it: Help would be under it.
  const open = useIsFocused() && wanted;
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
  useWayBack(open ? (onBack ? 2 : 1) : 0, onBack ?? onClose);
  const bar = hero ? {} : { back: onBack, onClose };
  return (
    <Modal
      visible={open}
      animationType={calm ? "fade" : "slide"}
      onRequestClose={onBack ?? onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {hero ? <OnPicture onBack={onBack} onClose={onClose} /> : null}
      <Screen {...bar} noHelp={!!hero} footer={footer} hero={hero}>
        {children}
      </Screen>
    </Modal>
  );
}

/** The bar, with each button on a round piece of paper so that it shows at any hour. */
function OnPicture({ onBack, onClose }: { onBack?: () => void; onClose: () => void }) {
  const { top } = useSafeAreaInsets();
  const { color } = useTheme();
  const round = [styles.round, { backgroundColor: color.page }];
  return (
    <View style={[styles.bar, { top: top + space.s }]}>
      {onBack ? (
        <Tap onPress={onBack} accessibilityLabel={kitWords.back} style={round}>
          <Icon name="arrow-left" />
        </Tap>
      ) : null}
      <HelpSign style={[round, styles.right]} />
      <Tap onPress={onClose} accessibilityLabel={kitWords.close} style={round}>
        <Icon name="x" />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    zIndex: 1,
    alignSelf: "center",
    width: "100%",
    maxWidth: size.page,
    paddingHorizontal: space.m,
    flexDirection: "row",
    gap: space.s,
    pointerEvents: "box-none",
  },
  right: { marginLeft: "auto" },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
