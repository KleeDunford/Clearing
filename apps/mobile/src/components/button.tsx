import { useContext, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { InColumns, radius, size, space, useTheme, useWide } from "@/theme";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { Tap } from "./pressable";
import { T } from "./text";

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /**
   * One "primary" per screen, and never for skipping. "quiet" is words alone. "danger" is for
   * deleting data, never for keeping or taking a thing: plain red words, last in the list.
   */
  kind?: "primary" | "secondary" | "quiet" | "danger";
  icon?: IconName;
  /** Nothing happens on a press. When something has to be filled in first, use `needs`. */
  disabled?: boolean;
  /**
   * What is still needed, in a sentence ("Pick one, and it's saved."). The button fades but still
   * answers: a press shows the sentence over it and has it read out. Pass false once it is there.
   */
  needs?: string | false | null;
  busy?: boolean;
  /** Says more than the label to a screen reader, when the label alone is unclear. */
  hint?: string;
  /** Read out instead of the label, for a number a screen reader would garble ("9 8 8"). */
  spoken?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({ needs, ...props }: ButtonProps) {
  // How often it was asked for. Each time it is said again.
  const [asked, setAsked] = useState(0);
  if (asked && !needs) setAsked(0);
  if (needs === undefined) return <Plain {...props} />;
  const answer = () => {
    setAsked(asked + 1);
    // iPhones have no live regions.
    if (needs && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(needs);
  };
  return (
    <View>
      {/* Here before its words are, or a screen reader won't notice them arrive. */}
      <View accessibilityLiveRegion="polite">
        {needs && asked ? (
          <T key={asked} as="small" style={styles.needs}>
            {needs}
          </T>
        ) : null}
      </View>
      <Plain
        {...props}
        faded={!!needs}
        hint={needs || props.hint}
        onPress={needs ? answer : props.onPress}
      />
    </View>
  );
}

function Plain({
  label,
  onPress,
  kind = "primary",
  icon,
  disabled,
  faded,
  busy,
  hint,
  spoken = label,
  style,
  testID,
}: Omit<ButtonProps, "needs"> & { faded?: boolean }) {
  const { color } = useTheme();
  const { wide } = useWide();
  const inColumns = useContext(InColumns);
  const plain = kind === "quiet" || kind === "danger";
  // Not ready yet, it goes pale and flat but can still be read. Fading it would lose the words.
  const pale = {
    bg: kind === "primary" ? color.brandWash : kind === "secondary" ? color.wash : "transparent",
    border: "transparent",
    tone: "inkQuiet" as const,
  };
  const looks = {
    primary: { bg: color.main, border: color.main, tone: "onMain" as const },
    secondary: { bg: color.card, border: color.lineStrong, tone: "ink" as const },
    quiet: { bg: "transparent", border: "transparent", tone: "brand" as const },
    danger: { bg: "transparent", border: "transparent", tone: "clay" as const },
  };
  const look = (disabled || faded) && !busy ? pale : looks[kind];
  return (
    <Tap
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={spoken}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
      testID={testID}
      style={[
        styles.button,
        wide && (plain ? styles.onEdge : !inColumns && styles.wide),
        { backgroundColor: look.bg, borderColor: look.border },
        style,
      ]}
    >
      <View style={styles.row}>
        {busy ? (
          <ActivityIndicator color={color[look.tone]} />
        ) : icon ? (
          <Icon name={icon} size={22} color={color[look.tone]} />
        ) : null}
        {/* Centred words on two lines would drift away from the icon. */}
        <T as="button" tone={look.tone} center={!icon} style={styles.label}>
          {label}
        </T>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.button,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingHorizontal: space.xl,
    paddingVertical: space.m,
    alignItems: "center",
    justifyContent: "center",
    // Tap fades what is turned off. A button says it with colour instead, so it can be read.
    opacity: 1,
  },
  // On a tablet a button as wide as the page has its words a hand's width from everything. In one
  // of two columns it is as wide as what it belongs to.
  wide: { maxWidth: size.control },
  // And one of words alone begins where the words of the page do.
  onEdge: { alignSelf: "flex-start", paddingHorizontal: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: space.s },
  label: { flexShrink: 1 },
  needs: { paddingBottom: space.s },
});
