import { checkInWords } from "@clearing/content/check-in";
import { onramp } from "@clearing/content/onramp";
import { checkInDueOn, checkInsOf, checkInWorry, settledButHarder } from "@clearing/core";
import type { CheckInSays, Data, DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Line, Lines, Sections, T } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { gap, useDrawing } from "@/theme";
import { dayName } from "../patterns/dates";
import { Also, Changes, Sentences } from "./changes";
import { HelpOffer } from "./help-offer";

/** The end of a check: what changed since the one before, or that this is where they start from. */
export function WhatItSays({
  data,
  today,
  says,
  since,
  onPast,
}: {
  data: Data;
  today: DateKey;
  says: CheckInSays | null;
  /** The day of the check before, as it is said. */
  since: string;
  onPast: () => void;
}) {
  const { saved, past } = checkInWords;
  const { spot } = useDrawing();
  const all = checkInsOf(data).length;
  const router = useRouter();
  const harder = settledButHarder(data);
  const dueOn = checkInDueOn(data);
  const next = dueOn && dueOn > today ? past.next(dayName(dueOn, today)) : "";
  return (
    <Sections>
      {says?.better ? (
        <View style={styles.better}>
          <Sentences {...says.better} today={today} />
        </View>
      ) : null}
      <HelpOffer data={data} />
      {says ? (
        <>
          <Changes {...says.changed} since={since} />
          <Also also={says.also} today={today} />
          {harder ? (
            <Lines>
              <Line
                title={onramp.roadmap.habits[harder].title}
                detail={checkInWords.changed.again}
                onPress={() => router.push("/roadmap")}
              />
            </Lines>
          ) : null}
        </>
      ) : (
        <>
          <T>{`${all === 1 ? saved.first : saved.later} ${next}`.trim()}</T>
          {checkInWorry(data).length ? null : (
            <Settle>
              <Spot name="cup" size={spot} />
            </Settle>
          )}
        </>
      )}
      {all > 1 ? (
        <View style={styles.end}>
          {says && next ? <T tone="inkSoft">{next}</T> : null}
          <Button kind="quiet" icon="calendar" label={saved.seeAll} onPress={onPast} />
        </View>
      ) : null}
    </Sections>
  );
}

const styles = StyleSheet.create({
  better: { gap: gap.overTitle },
  end: { gap: gap.under },
});
