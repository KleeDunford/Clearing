import { useContext, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import type { ViewInstance } from "react-native";
import type { SpotName } from "@clearing/content";
import { space, useTheme } from "@/theme";
import { Spot } from "./art";
import { hearOnce } from "./focus";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { InList } from "./list";
import { Tap } from "./pressable";
import { spoken } from "./spoken";
import { T } from "./text";

/*
 * There are three kinds of row, and no more:
 *   <Card>    one white card on a page, for the one main thing on it
 *   <LinkRow> a ruled line, for every other place to go or thing in a list
 *   <Panel>   a tinted panel, for "Right now" and nothing else
 */

/** A list written on ruled lines, for places to go. Quieter than a stack of cards. */
export function Lines({ children, label }: { children: ReactNode; label?: string }) {
  const { color } = useTheme();
  const list = useRef<ViewInstance>(null);
  useLayoutEffect(() => hearOnce(list.current, null));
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
  detail?: string;
  /** A line icon at the margin. */
  icon?: IconName;
  /** A small drawing at the margin, in place of an icon. */
  spot?: SpotName;
  /** Something else drawn there, about 56 across. */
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

/** Large text on a small phone leaves no room for a drawing. Icons are small enough to stay. */
const ROOMY = 260;

/** A place to go: what it is, a few quiet words if they help, and an arrow. */
export function LinkRow({
  title,
  detail,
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
  const roomy = useWindowDimensions().width / textScale >= ROOMY;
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
      {roomy ? spot ? <Spot name={spot} size={56} /> : art : null}
      <View style={styles.words}>
        <T as={quiet ? "body" : "strong"}>{title}</T>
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
      accessibilityLabel={spoken(title, typeof end === "string" && end, detail)}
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
