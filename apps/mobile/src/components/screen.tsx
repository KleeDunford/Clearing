import { kitWords } from "@clearing/content/kit";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import {
  useCallback,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode, Ref } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
  StyleProp,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { gap, radius, size, space, useTheme, useWide } from "@/theme";
import { HasTitle } from "./empty";
import { InSight, useFoot } from "./foot";
import {
  AmongButtons,
  Corner,
  CornerTaken,
  HelpCorner,
  HelpSign,
  OnTab,
  usePageTop,
} from "./help-link";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { useMenu } from "./menu";
import { PlaceContext, useScreenPlace } from "./place";
import { ProgressBar, progressWords } from "./progress";
import type { Progress } from "./progress";
import { Tap } from "./pressable";
import { Reveal, useRevealIn } from "./reveal";
import { spoken } from "./spoken";
import { ScrollToTop } from "./step";
import { T } from "./text";
import { TextSizeButton } from "./text-size";
import { usePhoneBack, useWayBack } from "./way-back";

/** How much room a picture has: `beside` the page at its full height, or across the top of it. */
export interface HeroRoom {
  beside: boolean;
  width: number;
  height: number;
}

export interface ScreenProps {
  children: ReactNode;
  /**
   * A picture from edge to edge behind the clock and the battery, for a page without a bar. A
   * function is told how much room there is, and then from 1024 px the picture stands at the left,
   * as tall as the window, with the page beside it: ({ beside, width, height }) => <Forest … />.
   */
  hero?: ReactNode | ((room: HeroRoom) => ReactNode);
  /** A small line over the title: a date, or what the page belongs to. */
  over?: string;
  /** Serif title at the top of the content. */
  title?: string;
  /** One quiet line under the title. */
  lede?: string;
  /** Something small at the end of the first line. Without a bar that place belongs to Help. */
  end?: ReactNode;
  /** True shows a back arrow. A function replaces what back does (for example the previous step). */
  back?: boolean | (() => void);
  /** Flows only: how many steps lie behind this one. Each is one way back. */
  behind?: number;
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
  /** An icon button at the top right. Not for Help, which is there already. */
  action?: { icon: IconName; label: string; onPress: () => void };
  /**
   * Leaves out the way to Help at the top right: the sign in the bar, or, on a page without a bar,
   * the sign and the word in the corner. For Help itself, and nothing else.
   */
  noHelp?: boolean;
  /** Puts "Text size" beside Help: the welcome's pages, where people meet the app. */
  textSize?: boolean;
  /**
   * Buttons that stay at the bottom of the screen: the main one, then the quieter ones. Where they
   * would take more than a third of the height they come after the page instead. On a wide page they
   * stand right under it.
   */
  footer?: ReactNode;
  /** For flows: which step this is, so the footer is measured afresh. */
  step?: string;
  /**
   * From 700 px, puts the page on a sheet of paper. Everything with an X or a progress bar has it
   * already.
   */
  sheet?: boolean;
  /**
   * Room for <Columns>, where there are two of them from 700 px. A page beside the menu is that wide
   * already.
   */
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
  behind = 1,
  backTo,
  onClose,
  progress,
  action,
  noHelp,
  textSize,
  footer,
  step,
  sheet,
  wide,
  scroll = true,
  scrollRef,
  testID,
}: ScreenProps) {
  const { color, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const wideWindow = useWide();
  const onTab = useContext(OnTab);
  const pageTop = usePageTop();
  const scroller = useRef<ScrollViewInstance>(null);
  useImperativeHandle(scrollRef, () => scroller.current!);
  const scrollToTop = useCallback(() => scroller.current?.scrollTo({ y: 0, animated: false }), []);
  // The way back of the phone and of the browser does what the arrow does. An arrow with no work
  // of its own leaves the page, and they do that by themselves.
  const ownBack = typeof back === "function" ? back : undefined;
  usePhoneBack(ownBack ?? onClose);
  useWayBack(ownBack ? Math.max(1, behind) : 0, () => ownBack?.());
  const { reveal, onScroll } = useRevealIn(scroller);
  const below = useMoreBelow();
  const low = window.height < SHEET_HEIGHT;
  // Also on a phone on its side, where a picture across the top would be a strip.
  const beside =
    typeof hero === "function" && !onTab && (wideWindow.desk || (wideWindow.wide && low));
  const picture =
    typeof hero === "function"
      ? hero({
          beside,
          width: beside ? Math.round(window.width * PICTURE_SHARE) : window.width,
          height: window.height,
        })
      : hero;
  const hasBar = !!back || !!onClose || !!action || progress !== undefined;
  const inFlow = sheet ?? (!!onClose || progress !== undefined);
  const onSheet = inFlow && !hero && !wide && wideWindow.wide && !low;
  const bottom = Math.max(insets.bottom, space.l);
  // The bar, and the air round a sheet and round the buttons on it.
  const taken = (hasBar ? BAR : 0) + (onSheet ? 2 * space.xl + space.l + bottom : 0);
  const foot = useFoot(step, window.height - insets.top - taken);
  // The tabs and every page that is opened from them: the menu, and one left and one right edge.
  const amongTabs = useMenu(!inFlow && !hero && !onTab) || onTab;
  // Where there is height to spare the buttons stand under what they belong to, and not far below.
  const close = wideWindow.wide && !!footer;
  const across = {
    maxWidth: onSheet
      ? size.page - 2 * SHEET_SIDE
      : beside
        ? BESIDE
        : wide || amongTabs
          ? size.wide
          : size.page,
  };
  const corner = !hasBar && !noHelp;
  // With no first line to stand beside, the way to Help has a line of its own. (A tab has one.)
  const alone = corner && (!hero || (beside && low)) && !onTab && !over && !title && !lede;

  const body = (
    <View
      style={[styles.body, across, beside && styles.middle, alone && { paddingTop: size.target }]}
    >
      <CornerTaken value={corner && !hero}>
        <Heading
          over={over}
          title={title}
          lede={lede}
          end={end ?? (corner && !hero ? <HelpCorner /> : undefined)}
          progress={progress}
        />
        <ScrollToTop value={scrollToTop}>
          <Reveal value={reveal}>
            <InSight value={foot.inSight}>
              <HasTitle value={!!title}>{children}</HasTitle>
            </InSight>
          </Reveal>
        </ScrollToTop>
      </CornerTaken>
    </View>
  );
  const buttons = footer ? (
    <View onLayout={foot.onLayout} style={[styles.footerInner, across]}>
      <AmongButtons value={true}>{footer}</AmongButtons>
    </View>
  ) : null;
  const stays = foot.stays || !scroll;
  const docked = !!buttons && stays;
  const paddingTop = hasBar ? undefined : hero && !beside ? 0 : pageTop;

  const page = (
    <>
      {hasBar && (
        <Bar
          {...{ back, backTo, onClose, action, progress, textSize }}
          help={!noHelp}
          style={
            onSheet
              ? { maxWidth: size.page, paddingHorizontal: SHEET_SIDE - BAR_INK, marginTop: space.s }
              : { maxWidth: across.maxWidth + 2 * size.margin }
          }
        />
      )}
      {scroll ? (
        <ScrollView
          ref={scroller}
          style={onSheet || close ? styles.asTall : styles.fill}
          contentContainerStyle={[
            styles.scroll,
            { paddingTop },
            onSheet && { paddingBottom: docked ? space.s : SHEET_SIDE },
            !onSheet && close && docked && { paddingBottom: 0 },
          ]}
          keyboardShouldPersistTaps="handled"
          onScroll={(e) => {
            onScroll(e);
            below.onScroll(e);
          }}
          onLayout={(e) => below.measure({ seen: e.nativeEvent.layout.height })}
          onContentSizeChange={(_width, height) => {
            below.measure({ all: height });
            foot.onContent(height);
          }}
          scrollEventThrottle={32}
        >
          {corner && !beside ? (
            <Corner onPicture={!!hero} textSize={textSize} menu={amongTabs} />
          ) : null}
          {picture && !beside ? <View style={styles.hero}>{picture}</View> : null}
          {body}
          {buttons && !stays ? <View style={styles.after}>{buttons}</View> : null}
        </ScrollView>
      ) : (
        <View style={[styles.fill, styles.scroll, { paddingTop }]}>{body}</View>
      )}
      {docked ? (
        <View
          style={[
            styles.footer,
            {
              borderTopColor: close && !below.more ? "transparent" : color.line,
              backgroundColor: onSheet ? "transparent" : color.page,
              paddingBottom: bottom,
            },
            close && styles.under,
            onSheet && styles.onSheet,
            // Words can end just at the fold. The shadow says there is more behind the buttons.
            scroll && below.more && { boxShadow: `0 -8px 14px -6px ${isDark ? "#000A" : "#0003"}` },
          ]}
        >
          {buttons}
        </View>
      ) : null}
    </>
  );

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[
        styles.page,
        beside && styles.row,
        { backgroundColor: color.page, paddingTop: hero ? 0 : insets.top },
      ]}
      testID={testID}
    >
      {beside ? <View style={styles.beside}>{picture}</View> : null}
      {/* The sheet begins at the same height on every step, and moves up only for a long one. */}
      {onSheet ? (
        <View style={[styles.overSheet, { flexBasis: window.height * OVER_SHEET }]} />
      ) : null}
      <View style={onSheet ? styles.asTall : styles.fill} key="page">
        {onSheet ? <Paper /> : null}
        {corner && beside ? (
          <Corner
            textSize={textSize}
            side={Math.max(size.margin, (window.width * (1 - PICTURE_SHARE) - BESIDE) / 2)}
          />
        ) : null}
        {page}
      </View>
      {onSheet ? <View style={[styles.underSheet, { minHeight: bottom }]} /> : null}
    </KeyboardAvoidingView>
  );
}

/** The sheet under a flow. It lies behind the bar, the page and the buttons, and is as tall. */
function Paper() {
  const { color, isDark } = useTheme();
  return (
    <View style={styles.behind}>
      <View
        style={[
          styles.paper,
          {
            backgroundColor: color.card,
            borderColor: color.line,
            boxShadow: isDark
              ? "0 6px 28px rgba(0, 0, 0, 0.28)"
              : "0 6px 28px rgba(33, 61, 46, 0.09)",
          },
        ]}
      />
    </View>
  );
}

/** Back, how far along, and at the right always in this order: Text size, Help, the X. */
function Bar({
  back,
  backTo = "/",
  onClose,
  action,
  progress,
  textSize,
  help,
  style,
}: Pick<ScreenProps, "back" | "backTo" | "onClose" | "action" | "progress" | "textSize"> & {
  help: boolean;
  style: StyleProp<ViewStyle>;
}) {
  const router = useRouter();
  const goBack =
    typeof back === "function"
      ? back
      : () => (router.canGoBack() ? router.back() : router.replace(backTo));
  return (
    <View style={[styles.bar, style]}>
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
        <Tap onPress={action.onPress} accessibilityLabel={action.label} style={styles.barButton}>
          <Icon name={action.icon} />
        </Tap>
      ) : null}
      {textSize ? <TextSizeButton style={styles.barButton} /> : null}
      {help ? <HelpSign style={styles.barButton} /> : null}
      {onClose ? (
        <Tap onPress={onClose} accessibilityLabel={kitWords.close} style={styles.barButton}>
          <Icon name="x" />
        </Tap>
      ) : null}
      {action || textSize || help || onClose ? null : <View style={styles.barButton} />}
    </View>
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
  // It goes with the first line of the page: the small one, or else the title.
  const high = over ? end : undefined;
  end = over ? undefined : end;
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
        <View style={[styles.over, high ? styles.titleLine : undefined]}>
          <T as="small" tone="inkSoft" style={high ? styles.title : undefined}>
            {over}
          </T>
          {high}
        </View>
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

/** Inside a sheet, from its edge to the words. */
const SHEET_SIDE = 44;
const SHEET_RADIUS = 6;
/** The least height that has room for a sheet with air round it. A phone on its side has not. */
const SHEET_HEIGHT = 560;
/** Of the window, over a sheet: what they are asked is then about a third of the way down. */
const OVER_SHEET = 0.13;
/** Of the window, for a picture beside the page. */
const PICTURE_SHARE = 0.5;
/** The widest line beside a picture. */
const BESIDE = 440;
/** How tall the bar is. */
const BAR = 56;
/** From the edge of a button in the bar to the ink of its arrow. */
const BAR_INK = (size.target - 24) / 2 + 4;
/** Between the parts of a page that have no wrapper of their own. */
const BETWEEN = space.l;

const styles = StyleSheet.create({
  page: { flex: 1 },
  row: { flexDirection: "row" },
  fill: { flex: 1 },
  // As tall as what is in it, and scrolling when that is more than there is room for.
  asTall: { flexGrow: 0, flexShrink: 1, flexBasis: "auto", minHeight: 0 },
  // The arrow and the X are drawn in from the edge of their buttons. This puts the ink of the arrow
  // on the edge of the title, on a phone, on a sheet, and on a page that stops growing.
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: size.margin - BAR_INK,
    minHeight: BAR,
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
  hero: { marginHorizontal: -size.margin, marginBottom: space.l },
  beside: { width: `${PICTURE_SHARE * 100}%`, overflow: "hidden" },
  middle: { justifyContent: "center" },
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
  under: { paddingTop: gap.group },
  onSheet: {
    width: "100%",
    maxWidth: size.page - 2,
    alignSelf: "center",
    paddingHorizontal: SHEET_SIDE - 1,
    paddingBottom: SHEET_SIDE - space.s,
    borderBottomLeftRadius: SHEET_RADIUS,
    borderBottomRightRadius: SHEET_RADIUS,
  },
  after: { paddingTop: gap.group },
  footerInner: { width: "100%", alignSelf: "center", gap: space.s },
  overSheet: { flexGrow: 0, flexShrink: 1000, minHeight: space.xl },
  underSheet: { flexGrow: 1, flexShrink: 0 },
  behind: { ...StyleSheet.absoluteFill, alignItems: "center", pointerEvents: "none" },
  paper: {
    flex: 1,
    width: "100%",
    maxWidth: size.page,
    borderWidth: 1,
    borderRadius: SHEET_RADIUS,
  },
});
