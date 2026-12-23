import { history } from "@clearing/content/history";
import { reflect } from "@clearing/content/reflect";
import { beliefLabels } from "@clearing/content/reframes";
import { deleteReflection, isQuiet } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Screen, T } from "@/components";
import { Sketch } from "@/components/art";
import { commit, store, useData, useToday } from "@/data";
import { space } from "@/theme";
import { weather } from "./drawings";
import { wentOutName } from "./names";
import { Quote } from "./quote";
import { dateName } from "./when";

const words = history.day;

/** One day as it was written, whole, on one page. */
export function DayPage({ date, onChange }: { date: DateKey; onChange?: () => void }) {
  const router = useRouter();
  const today = useToday();
  const data = useData();
  const day = data.reflections[date];
  const [removing, setRemoving] = useState(false);
  // Gone for the moment between deleting it and leaving.
  if (!day) return <Screen back>{null}</Screen>;

  const remove = () => {
    setRemoving(false);
    router.dismissTo({ pathname: "/history", params: { removed: date } });
    void commit(deleteReflection(store.getData(), date));
  };

  return (
    <Screen title={dateName(date, today)} back backTo="/history">
      {isQuiet(day) && <T>{history.summary({ cameIn: [], wentOut: [] })}</T>}
      {day.cameIn.length > 0 && (
        <Part title={words.cameIn}>
          {day.cameIn.map((t) => (
            <Line key={t.id} what={t.what} how={reflect.cameIn.routes[t.route]} />
          ))}
        </Part>
      )}
      {day.wentOut.length > 0 && (
        <Part title={words.wentOut}>
          {day.wentOut.map((t) => (
            <Line key={t.id} what={wentOutName(data, t)} how={reflect.wentOut.ways[t.way]} />
          ))}
        </Part>
      )}
      {day.urgesRidden > 0 && <T>{words.leftTimes(day.urgesRidden)}</T>}
      {day.feelings.length > 0 && (
        <Part title={words.feelings}>
          <T>{sentenceOf(day.feelings.map((f) => reflect.felt.feelings[f]))}</T>
        </Part>
      )}
      {day.beliefs.length > 0 && (
        <Part title={words.reasons}>
          {day.beliefs.map((b) => (
            <T key={b}>{beliefLabels[b].label}</T>
          ))}
        </Part>
      )}
      {day.learned ? (
        <Part title={words.learned}>
          <T>{day.learned}</T>
        </Part>
      ) : null}
      {day.reframe ? (
        <Part title={words.thought}>
          <Quote>{day.reframe}</Quote>
        </Part>
      ) : null}
      {day.dayRating ? (
        <Part title={words.rating}>
          <View style={styles.rating}>
            <Sketch drawing={weather[day.dayRating]} size={48} />
            <T>{reflect.day.ratings[day.dayRating]}</T>
          </View>
        </Part>
      ) : null}
      <View style={styles.end}>
        <T as="small" tone="inkSoft">
          {onChange ? reflect.editing : history.closed}
        </T>
        {onChange && <Button label={history.edit} kind="secondary" onPress={onChange} />}
        <Button label={history.remove.button} kind="quiet" onPress={() => setRemoving(true)} />
      </View>
      <Confirm
        open={removing}
        onClose={() => setRemoving(false)}
        title={history.remove.title}
        body={history.remove.body}
        confirmLabel={history.remove.yes}
        cancelLabel={history.remove.no}
        onConfirm={remove}
        danger
      />
    </Screen>
  );
}

/** "Tired, proud". */
const sentenceOf = ([first = "", ...rest]: string[]) =>
  [first, ...rest.map((word) => word.toLowerCase())].join(", ");

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.part}>
      <T as="small" tone="inkSoft" accessibilityRole="header">
        {title}
      </T>
      {children}
    </View>
  );
}

function Line({ what, how }: { what: string; how: string }) {
  return (
    <T>
      {what || reflect.unnamed}
      <T tone="inkSoft">{`, ${how.toLowerCase()}`}</T>
    </T>
  );
}

const styles = StyleSheet.create({
  part: { gap: 2 },
  rating: { flexDirection: "row", alignItems: "center", gap: space.m },
  end: { gap: space.m, marginTop: space.l },
});
