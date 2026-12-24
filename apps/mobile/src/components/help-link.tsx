import { kitWords } from "@clearing/content/kit";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OnPaper, radius, size, space, type, useRoom, useTheme, useWide } from "@/theme";
import { Button } from "./button";
import { Icon } from "./icon";
import { Tap } from "./pressable";
import { scaleOf, T } from "./text";
import { TextSizeButton } from "./text-size";

/**
 * One page of Help offered in words, where it is the answer to what somebody has said: `need`
 * "talk" is someone to talk to, for a heavy evening. Help itself needs no link in a page: it is at
 * the top right of every one.
 */
export function HelpLink({ label = kitWords.help, need }: { label?: string; need?: string }) {
  const router = useRouter();
  // Under a button it stands as every small action does. In a page it is one more line of it.
  const withButtons = useContext(AmongButtons);
  return (
    <Button
      kind="quiet"
      icon="life-buoy"
      label={label}
      onPress={() => router.push(helpRoute(need))}
      style={withButtons ? undefined : styles.link}
    />
  );
}

const helpRoute = (need?: string) => (need ? `/help?need=${need}` : "/help") as Href;

/** True among the buttons at the foot of a page or a panel. */
export const AmongButtons = createContext(false);
/** True on the five tabs. */
export const OnTab = createContext(false);
/** True where Help stands in the corner, level with the first line of the page. */
export const CornerTaken = createContext(false);

/** Where a page without a bar begins. On a small phone the words start higher. */
export const usePageTop = () => (useRoom().height < SMALL ? space.m : space.xl);
/** A height in words: a small phone, or a middling one with large text. */
const SMALL = 560;

/** How tall the first line of a tab is, whatever is on it: Help is level with its middle. */
function useFirstLine() {
  const { textScale } = useTheme();
  const { scale } = useRoom();
  return (type.title.line * scaleOf("title", textScale) * scale) / textScale;
}

/**
 * Help, and "Text size" on the welcome's pages, in the top right corner: the same spot on every
 * tab, to the pixel, so nobody in trouble has to look for it. <Screen> puts it there. A page that
 * is not made of <Screen> puts it in its own scrolling part, at the start.
 *
 * `onPicture` is for a page with a picture behind the clock: each gets a small paper label.
 */
export function Corner({
  onPicture,
  textSize,
  menu,
  side: given,
}: {
  onPicture?: boolean;
  textSize?: boolean;
  /** The menu is beside the page. */
  menu?: boolean;
  /** From the right edge to its words, on a page that is narrower than the window. */
  side?: number;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { desk } = useWide();
  const words = useRoom().width;
  const tab = useContext(OnTab);
  // Its words end where the page does.
  const page = (tab || menu) && desk ? width - size.side : width;
  const side = given ?? Math.max(size.margin, (page - size.wide) / 2);
  const top = (onPicture ? insets.top : 0) + usePageTop() + useFirstLine() / 2 - size.target / 2;
  const things = (
    <>
      {textSize ? (
        <OnLabel on={onPicture}>
          {/* Both words don't fit a small phone. The letters are plain enough, and are read out. */}
          <TextSizeButton word={words >= ROOM_FOR_BOTH} style={styles.thing} />
        </OnLabel>
      ) : null}
      <OnLabel on={onPicture}>
        <HelpWord />
      </OnLabel>
    </>
  );
  return (
    <View style={[styles.corner, { top, right: side - INSIDE }]}>
      {onPicture ? <OnPaper value={true}>{things}</OnPaper> : things}
    </View>
  );
}
const ROOM_FOR_BOTH = 330;
/** The room to press reaches past the words. */
const INSIDE = space.m;

function HelpWord() {
  const router = useRouter();
  const { color } = useTheme();
  return (
    <Tap
      onPress={() => router.push(helpRoute())}
      accessibilityLabel={kitWords.help}
      style={styles.thing}
    >
      <Icon name="life-buoy" color={color.brand} />
      <T as="label" tone="brand" numberOfLines={1}>
        {kitWords.help}
      </T>
    </Tap>
  );
}

/** A slip of paper behind something in the corner, so it can be read on the painting. */
function OnLabel({ on, children }: { on?: boolean; children: ReactNode }) {
  const { color } = useTheme();
  if (!on) return children;
  return (
    <View>
      <View
        style={[styles.label, { backgroundColor: color.card, borderColor: color.line }]}
        aria-hidden
      />
      {children}
    </View>
  );
}

/** Help in the bar of a page or a step: the sign alone, left of the X. */
export function HelpSign({ style }: { style: StyleProp<ViewStyle> }) {
  const router = useRouter();
  return (
    <Tap onPress={() => router.push(helpRoute())} accessibilityLabel={kitWords.help} style={style}>
      <Icon name="life-buoy" />
    </Tap>
  );
}

/**
 * Keeps the end of a page's first line free for Help, which <Screen> puts there itself. It is in
 * every <Screen title>. A page with a heading of its own puts it in the same row as its first line,
 * and then that line is level with Help.
 */
export function HelpCorner() {
  const { scale } = useRoom();
  const height = useFirstLine();
  if (!useContext(CornerTaken)) return null;
  const width = INSIDE + 24 * Math.min(scale, 1.15) + space.s + 38 * scale;
  return <View style={{ width, height }} />;
}

const styles = StyleSheet.create({
  link: { alignSelf: "flex-start", paddingHorizontal: 0 },
  corner: { position: "absolute", zIndex: 1, flexDirection: "row", gap: space.s },
  thing: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    paddingHorizontal: INSIDE,
    borderRadius: radius.field,
  },
  label: {
    ...StyleSheet.absoluteFill,
    top: 4,
    bottom: 4,
    borderRadius: 4,
    borderWidth: 1,
    boxShadow: "0 1px 5px rgba(11, 24, 21, 0.22)",
  },
});
