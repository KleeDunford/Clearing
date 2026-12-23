import { kitWords } from "@clearing/content/kit";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useCallback, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { gap, radius, size, space, useRoom, useTheme } from "@/theme";
import { useFoot } from "./foot";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { PlaceContext, useScreenPlace } from "./place";
import { ProgressBar, progressWords } from "./progress";
import type { Progress } from "./progress";
import { Tap } from "./pressable";
import { Reveal, useRevealIn } from "./reveal";
import { spoken } from "./spoken";
import { ScrollToTop } from "./step";
import { T } from "./text";

export interface ScreenProps {
  children: ReactNode;
  /** A picture from edge to edge behind the clock and the battery, for a page without a bar. */
  hero?: ReactNode;
  /** A small line over the title: a date, or what the page belongs to. */
  over?: string;
  /** Serif title at the top of the content. */
  title?: string;
  /** One quiet line under the title. */
  lede?: string;
  /** Something small at the end of the title's line: <HelpCorner /> on every tab. */
  end?: ReactNode;
  /** True shows a back arrow. A function replaces what back does (for example the previous step). */
  back?: boolean | (() => void);
  /** Where back goes when this screen was opened from a link or a refresh. Default Today. */
  backTo?: Href;
  /** Flows only: closes the whole flow. Shown as an X at the right. */
  onClose?: () => void;
  /** Flows only: which step of how many ({ at: 3, of: 8 }), or a part from 0 to 1. */
  progress?: Progress;
  /**
   * What the browser calls the page, in its tab and its history. Only for a page whose title is
   * the person's own words, which other people who use the computer could read there.
   */
  pageTitle?: string;
  /** An icon button at the top right. */
  action?: { icon: IconName; label: string; onPress: () => void };
  /**
   * Buttons that stay at the bottom of the screen: the main one, then the quieter ones. Where they
   * would take more than a third of the height they come after the page instead.
   */
  footer?: ReactNode;
  /** For flows: which step this is, so the footer is measured afresh. */
  step?: string;
  /** Room for <Columns>, on a screen that has two of them from 768 px. */
  wide?: boolean;
  scroll?: boolean;
  scrollRef?: Ref<ScrollViewInstance>;
  testID?: string;
}

/** Every screen and every step of a flow. Handles safe areas, the keyboard, width and the header. */
export function Screen({ pageTitle, ...props }: ScreenProps) {
  const place = useScreenPlace();
  useLayoutEffect(() => place.nameWhole(pageTitle), [place, pageTitle]);
  return (
    <PlaceContext value={place}>
      <Frame {...props} />
    </PlaceContext>
  );
}

function Frame({
  children,
  hero,
  over,
  title,
  lede,
  end,
  back,
  backTo = "/",
  onClose,
  progress,
  action,
  footer,
  step,
  wide,
  scroll = true,
  scrollRef,
  testID,
}: ScreenProps) {
  const { color, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scroller = useRef<ScrollViewInstance>(null);
  useImperativeHandle(scrollRef, () => scroller.current!);
  const scrollToTop = useCallback(() => scroller.current?.scrollTo({ y: 0, animated: false }), []);
  const { reveal, onScroll } = useRevealIn(scroller);
  const below = useMoreBelow();
  const foot = useFoot(step);
  const across = { maxWidth: wide ? size.wide : size.page };
  const goBack =
    typeof back === "function"
      ? back
      : () => (router.canGoBack() ? router.back() : router.replace(backTo));
  // Without a bar the words start lower down, if the phone can spare it.
  const noBar = { paddingTop: useRoom().height < SMALL ? space.m : space.xl };
  const top = hero ? styles.underHero : noBar;
  const hasBar = !!back || !!onClose || !!action || progress !== undefined;
  const body = (
    <View style={[styles.body, across]}>
      <Heading over={over} title={title} lede={lede} end={end} progress={progress} />
      <ScrollToTop value={scrollToTop}>
        <Reveal value={reveal}>{children}</Reveal>
      </ScrollToTop>
    </View>
  );
  const buttons = footer ? (
    <View onLayout={foot.onLayout} style={[styles.footerInner, across]}>
      {footer}
    </View>
  ) : null;
  const stays = foot.stays || !scroll;
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.page, { backgroundColor: color.page, paddingTop: hero ? 0 : insets.top }]}
      testID={testID}
    >
      {hasBar && (
        <View style={[styles.bar, { maxWidth: across.maxWidth + 2 * size.margin }]}>
          {back ? (
            <Tap onPress={goBack} accessibilityLabel={kitWords.back} style={styles.barButton}>
              <Icon name="arrow-left" />
            </Tap>
          ) : (
            <View style={styles.barButton} />
          )}
          <View style={styles.barMiddle}>
            {progress !== undefined && <ProgressBar value={progress} />}
          </View>
          {action ? (
            <Tap
              onPress={action.onPress}
              accessibilityLabel={action.label}
              style={styles.barButton}
            >
              <Icon name={action.icon} />
            </Tap>
          ) : onClose ? (
            <Tap onPress={onClose} accessibilityLabel={kitWords.close} style={styles.barButton}>
              <Icon name="x" />
            </Tap>
          ) : (
            <View style={styles.barButton} />
          )}
        </View>
      )}
      {scroll ? (
        <ScrollView
          ref={scroller}
          style={styles.fill}
          contentContainerStyle={[styles.scroll, !hasBar && top]}
          keyboardShouldPersistTaps="handled"
          onScroll={(e) => {
            onScroll(e);
            below.onScroll(e);
          }}
          onLayout={(e) => below.measure({ seen: e.nativeEvent.layout.height })}
          onContentSizeChange={(_width, height) => below.measure({ all: height })}
          scrollEventThrottle={32}
        >
          {hero ? <View style={styles.hero}>{hero}</View> : null}
          {body}
          {buttons && !stays ? <View style={styles.after}>{buttons}</View> : null}
        </ScrollView>
      ) : (
        <View style={[styles.fill, styles.scroll, !hasBar && top]}>{body}</View>
      )}
      {buttons && stays ? (
        <View
          style={[
            styles.footer,
            {
              borderTopColor: color.line,
              backgroundColor: color.page,
              paddingBottom: Math.max(insets.bottom, space.l),
            },
            // Words can end just at the fold. The shadow says there is more behind the buttons.
            scroll && below.more && { boxShadow: `0 -8px 14px -6px ${isDark ? "#000A" : "#0003"}` },
          ]}
        >
          {buttons}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** The top of a page or a step: a small line, the title, and a few words. The same gaps everywhere. */
export function Heading({
  over,
  title,
  lede,
  end,
  progress,
}: {
  over?: string;
  title?: string;
  lede?: string;
  end?: ReactNode;
  progress?: Progress;
}) {
  if (!over && !title && !lede) return null;
  // A phone goes to the title, past the line over it and the bar at the top. (Browsers: readWith.)
  const heard = spoken(title, over, progress !== undefined && progressWords(progress));
  const name = title ? (
    <T
      as="title"
      accessibilityLabel={Platform.OS === "web" || heard === title ? undefined : heard}
      style={end ? styles.title : undefined}
    >
      {title}
    </T>
  ) : null;
  return (
    <View style={styles.heading}>
      {over ? (
        <T as="small" tone="inkSoft" style={styles.over}>
          {over}
        </T>
      ) : null}
      {end ? (
        <View style={styles.titleLine}>
          {name}
          {end}
        </View>
      ) : (
        name
      )}
      {lede ? <T tone="inkSoft">{lede}</T> : null}
    </View>
  );
}

/** Whether some of the page is still out of sight at the bottom. */
function useMoreBelow() {
  const [more, setMore] = useState(false);
  const size = useRef({ all: 0, seen: 0, at: 0 });
  const measure = useCallback((part: Partial<typeof size.current>) => {
    Object.assign(size.current, part);
    const { all, seen, at } = size.current;
    // The last bit is only the space under the words.
    setMore(seen > 0 && all - seen - at > space.xxl);
  }, []);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => measure({ at: e.nativeEvent.contentOffset.y }),
    [measure],
  );
  return { more, measure, onScroll };
}

/** A height in words: a small phone, or a middling one with large text. */
const SMALL = 560;
/** Between the parts of a page that have no wrapper of their own. */
const BETWEEN = space.l;

const styles = StyleSheet.create({
  page: { flex: 1 },
  fill: { flex: 1 },
  // The arrow and the X are drawn in from the edge of their buttons. This puts the ink of the arrow
  // on the edge of the title, on a phone and on a page that stops growing.
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: size.margin - (size.target - 24) / 2 - 4,
    minHeight: 56,
    width: "100%",
    alignSelf: "center",
  },
  barButton: {
    width: size.target,
    height: size.target,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  barMiddle: { flex: 1, paddingHorizontal: space.s },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: size.margin,
    paddingTop: space.s,
    paddingBottom: space.xxl,
  },
  underHero: { paddingTop: 0 },
  hero: { marginHorizontal: -size.margin, marginBottom: space.l },
  heading: { gap: gap.under, marginBottom: gap.group - BETWEEN },
  over: { marginBottom: gap.overTitle - gap.under },
  titleLine: { flexDirection: "row", alignItems: "center", gap: space.m },
  title: { flex: 1 },
  body: { width: "100%", alignSelf: "center", gap: BETWEEN, flexGrow: 1 },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space.m,
    paddingHorizontal: size.margin,
  },
  after: { paddingTop: gap.group },
  footerInner: { width: "100%", alignSelf: "center", gap: space.s },
});
