import { kitWords } from "@clearing/content/kit";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useCallback, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, size, space, useTheme } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { PlaceContext, useScreenPlace } from "./place";
import { ProgressBar } from "./progress";
import type { Progress } from "./progress";
import { Tap } from "./pressable";
import { Reveal, useRevealIn } from "./reveal";
import { ScrollToTop } from "./step";
import { T } from "./text";

export interface ScreenProps {
  children: ReactNode;
  /** Serif title at the top of the content. */
  title?: string;
  /** One quiet line under the title. */
  lede?: string;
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
  /** Buttons that stay at the bottom of the screen. */
  footer?: ReactNode;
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
  title,
  lede,
  back,
  backTo = "/",
  onClose,
  progress,
  action,
  footer,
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
  const goBack =
    typeof back === "function"
      ? back
      : () => (router.canGoBack() ? router.back() : router.replace(backTo));
  const hasBar = !!back || !!onClose || !!action || progress !== undefined;
  const body = (
    <View style={styles.body}>
      {title || lede ? (
        <View style={styles.heading}>
          {title ? <T as="title">{title}</T> : null}
          {lede ? <T tone="inkSoft">{lede}</T> : null}
        </View>
      ) : null}
      <ScrollToTop value={scrollToTop}>
        <Reveal value={reveal}>{children}</Reveal>
      </ScrollToTop>
    </View>
  );
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.page, { backgroundColor: color.page, paddingTop: insets.top }]}
      testID={testID}
    >
      {hasBar && (
        <View style={styles.bar}>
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
          contentContainerStyle={[styles.scroll, !hasBar && styles.noBar]}
          keyboardShouldPersistTaps="handled"
          onScroll={(e) => {
            onScroll(e);
            below.onScroll(e);
          }}
          onLayout={(e) => below.measure({ seen: e.nativeEvent.layout.height })}
          onContentSizeChange={(_width, height) => below.measure({ all: height })}
          scrollEventThrottle={32}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={[styles.fill, styles.scroll, !hasBar && styles.noBar]}>{body}</View>
      )}
      {footer ? (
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
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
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

const styles = StyleSheet.create({
  page: { flex: 1 },
  fill: { flex: 1 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.s,
    minHeight: 56,
    width: "100%",
    maxWidth: size.page + 32,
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
    paddingHorizontal: space.xl - 2,
    paddingTop: space.s,
    paddingBottom: space.xxl,
  },
  noBar: { paddingTop: space.xl },
  heading: { gap: space.s, marginBottom: space.xs },
  body: { width: "100%", maxWidth: size.page, alignSelf: "center", gap: space.l, flexGrow: 1 },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space.m,
    paddingHorizontal: space.xl - 2,
  },
  footerInner: { width: "100%", maxWidth: size.page, alignSelf: "center", gap: space.s },
});
