import { checkInWords } from "@clearing/content/check-in";
import { checkInsOf, checkInTrend, checkInWorry } from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { space } from "@/theme";
import { monthName } from "../patterns/dates";
import { HelpOffer } from "./help-offer";

/** The end of a check: what has changed over months, if anything clearly has, or a plain thank you. */
export function WhatItSays({
  data,
  today,
  onPast,
}: {
  data: Data;
  today: DateKey;
  onPast: () => void;
}) {
  const { saved, trend: words } = checkInWords;
  const trend = checkInTrend(data);
  const changed = trend.ready ? trend.questions.filter((q) => q.change !== "same") : [];
  // What has eased comes first.
  changed.sort((a, b) => Number(b.change === "easier") - Number(a.change === "easier"));
  return (
    <>
      <HelpOffer data={data} />
      {trend.ready && changed.length ? (
        <View style={styles.changes}>
          {changed.map((q) => (
            <T key={q.id} as="heading" accessibilityRole="text">
              {words.change(q.id, q.change, monthName(trend.since, today))}
            </T>
          ))}
        </View>
      ) : (
        <T>{checkInsOf(data).length === 1 ? saved.first : saved.later}</T>
      )}
      {trend.ready ? (
        <Button kind="quiet" icon="calendar" label={saved.seeAll} onPress={onPast} />
      ) : null}
      {!changed.length && !checkInWorry(data).length && (
        <View style={styles.art}>
          <Settle>
            <Spot name="cup" size={132} />
          </Settle>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  changes: { gap: space.m },
  art: { flex: 1, justifyContent: "center", paddingVertical: space.l },
});
