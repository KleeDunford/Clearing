import { useContext } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { SpotName } from "@clearing/content";
import { InColumns, size, space, useDrawing, useRoom, useTheme } from "@/theme";
import { Spot } from "./art";
import { unbroken } from "./breaks";
import { useHeardOnce } from "./heard";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { InList } from "./list";
import { Tap } from "./pressable";
import { spoken } from "./spoken";
import { scaleOf, T } from "./text";
import { fitsIn } from "./word-width";

/*
 * There are three kinds of row, and no more:
 *   <Card>    one white card on a page, for the one main thing on it
 *   <LinkRow> a ruled line, for every other place to go or thing in a list
 *   <Panel>   a tinted panel, for "Right now" and nothing else
 */

/** A list written on ruled lines, for places to go. Quieter than a stack of cards. */
export function Lines({ children, label }: { children: ReactNode; label?: string }) {
  const { color } = useTheme();
  const list = useHeardOnce();
  return (
    <View
      ref={list}
      role="list"
      accessibilityLabel={label}
      style={{ borderTopWidth: 1, borderTopColor: color.line }}
    >
      {children}
    </View>
  );
}

/** One line of <Lines>, or of a <List> with two columns. */
export function Line(props: Omit<LinkRowProps, "first" | "boxed">) {
  const { color } = useTheme();
  const inList = useContext(InList);
  return (
    <View
      role={inList ? undefined : "listitem"}
      style={{ borderBottomWidth: 1, borderBottomColor: color.line }}
    >
      <LinkRow first {...props} />
    </View>
  );
}

export interface LinkRowProps {
  title: string;
  /** Read out in place of the title, where that alone doesn't say what a press does. */
  heard?: string;
  detail?: string;
  /** Something they wrote themselves, under the title and in their hand. */
  own?: string;
  /** A line icon at the margin. */
  icon?: IconName;
  /** A small drawing at the margin, in place of an icon. */
  spot?: SpotName;
  /** Something else drawn there, as large as `useDrawing().row` says. */
  art?: ReactNode;
  /** An aside, in ordinary weight. */
  quiet?: boolean;
  right?: IconName;
  /**
   * In place of the arrow. A word or a date is read out after the title. Anything drawn is not: say
   * it in `detail` too.
   */
  end?: ReactNode;
  /** No rule over it. */
  first?: boolean;
  /** On its own, with a rule over and under it. */
  boxed?: boolean;
  /** For a row that opens in place. */
  expanded?: boolean;
  /** Leave out for a row that says something and leads nowhere. */
  onPress?: () => void;
  testID?: string;
}

/** How wide a letter of a row's title is on average, at the usual size. Measured on the page. */
const LETTER = 9.4;
/** What a row holds beside its title and its drawing: the arrow, and the space round both. */
const BESIDE = 24 + 2 * space.m;

/**
 * The room a drawing leaves for the title, and whether that is enough: two lines are fine, and with
 * three or more the words need the whole width. Then the drawing goes, and only then.
 */
function useSpaceFor(title: string, drawing: number): { roomy: boolean; room: number } {
  const { width, scale } = useRoom();
  const inColumns = useContext(InColumns);
  const page = Math.min(width * scale - 2 * size.margin, inColumns ? size.wide / 2 : size.page);
  const room = page - drawing - BESIDE;
  const letters = Math.floor(room / (LETTER * scale));
  let lines = 1;
  let at = 0;
  for (const word of title.split(/\s+/)) {
    if (at && at + 1 + word.length > letters) [lines, at] = [lines + 1, word.length];
    else at += (at ? 1 : 0) + word.length;
    // A word that is wider than the row is broken in two.
    if (at > letters) lines++;
  }
  return { roomy: lines < 3, room };
}

/** Their words in a row, or in one line on a page, are a size smaller than in the notebook. */
export const ownSize = (textScale: number) => ({
  fontSize: 19 * scaleOf("written", textScale),
  lineHeight: 26 * scaleOf("written", textScale),
});

/** A place to go: what it is, a few quiet words if they help, and an arrow. */
export function LinkRow({
  title,
  heard = title,
  detail,
  own,
  icon,
  spot,
  art,
  quiet,
  right = "chevron-right",
  end,
  first,
  boxed,
  expanded,
  onPress,
  testID,
}: LinkRowProps) {
  const { color, textScale } = useTheme();
  const drawing = useDrawing().row;
  const { roomy, room } = useSpaceFor(title, drawing);
  const as = quiet ? "body" : "strong";
  // There can be an X beside the row. How wide something else at its end is, isn't known here.
  const together = end === undefined ? unbroken(title, fitsIn(as, textScale, room - 56)) : title;
  const rule = { borderColor: color.line };
  const style = [
    styles.row,
    rule,
    !first && !boxed && styles.over,
    boxed && [styles.over, styles.under],
  ];
  const inside = (
    <>
      {icon ? <Icon name={icon} color={color.brand} /> : null}
      {roomy ? spot ? <Spot name={spot} size={drawing} /> : art : null}
      <View style={styles.words}>
        <T as={as}>{together}</T>
        {own ? (
          <T as="written" tone="inkSoft" style={ownSize(textScale)}>
            {own}
          </T>
        ) : null}
        {detail ? (
          <T as="small" tone="inkSoft">
            {detail}
          </T>
        ) : null}
      </View>
      {typeof end === "string" ? (
        <T as="small" tone="inkSoft">
          {end}
        </T>
      ) : (
        (end ?? (onPress ? <Icon name={right} color={color.inkQuiet} /> : null))
      )}
    </>
  );
  if (!onPress)
    return (
      <View style={style} testID={testID}>
        {inside}
      </View>
    );
  return (
    <Tap
      onPress={onPress}
      accessibilityLabel={spoken(heard, typeof end === "string" && end, own, detail)}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      aria-expanded={expanded}
      testID={testID}
      style={style}
    >
      {inside}
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    minHeight: 64,
    paddingVertical: space.m,
  },
  over: { borderTopWidth: 1 },
  under: { borderBottomWidth: 1 },
  words: { flex: 1, gap: 2 },
});
