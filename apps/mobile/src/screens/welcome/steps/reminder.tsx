/** The last thing, and the only one that asks for something. Never shown in a browser. */
import { onramp } from "@clearing/content/onramp";
import { clockLabel } from "@clearing/content/settings";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chips, Icon, Notice, T, Tap } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { Drawing } from "../drawing";
import type { Onramp } from "../use-onramp";
import type { ReminderOffer } from "../use-reminder-offer";
import type { StepView } from "./view";

const words = onramp.reminder;

export function reminder({ skip }: Onramp, offer: ReminderOffer): StepView {
  return {
    above: <Drawing name="lamp" />,
    title: words.title,
    help: words.body,
    body: offer.blocked ? (
      <View accessibilityLiveRegion="polite">
        <Notice>{words.blocked}</Notice>
      </View>
    ) : (
      <>
        <WhichTime time={offer.time} onChange={offer.setTime} />
        <T as="small" tone="inkSoft">
          {words.permission}
        </T>
      </>
    ),
    footer: offer.blocked ? (
      <Button label={onramp.nav.continue} onPress={skip} />
    ) : (
      <>
        <Button
          label={words.yes(clockLabel(offer.time))}
          busy={offer.asking}
          onPress={() => void offer.yes()}
        />
        <Button label={words.no} kind="quiet" onPress={skip} />
      </>
    ),
  };
}

const EARLIEST = 12 * 60;
const LATEST = 23 * 60 + 30;
const STEP = 30;
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const timeAt = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

function WhichTime({ time, onChange }: { time: string; onChange: (time: string) => void }) {
  const { color } = useTheme();
  const listed = words.times.some((t) => t.value === time);
  const [other, setOther] = useState(!listed);
  const at = minutesOf(time);
  const nudge = (label: string, icon: "minus" | "plus", to: number) => (
    <Tap
      onPress={() => onChange(timeAt(to))}
      disabled={to < EARLIEST || to > LATEST}
      accessibilityLabel={label}
      style={[styles.nudge, { borderColor: color.lineStrong, backgroundColor: color.card }]}
    >
      <Icon name={icon} />
    </Tap>
  );
  return (
    <>
      <Chips
        single
        options={[...words.times, { value: "other", label: words.other }]}
        value={[other ? "other" : time]}
        onChange={([picked]) => {
          // Tapping the time that is already picked leaves it picked.
          if (!picked) return;
          setOther(picked === "other");
          if (picked !== "other") onChange(picked);
        }}
        label={words.title}
      />
      {other && (
        <View style={styles.clock}>
          {nudge(words.earlier, "minus", at - STEP)}
          <T as="heading" center accessibilityLiveRegion="polite" style={styles.time}>
            {clockLabel(time)}
          </T>
          {nudge(words.later, "plus", at + STEP)}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  clock: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.m },
  time: { minWidth: 116 },
  nudge: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
