import {
  pauseFinish,
  pauseFinishWaiting,
  pauseWords,
  placeLabels,
  toOptions,
} from "@clearing/content/pause";
import { today as todayWords } from "@clearing/content/today";
import { isEvening, profileOf, verdictOf, waitingList } from "@clearing/core";
import type { DateKey, PauseDraft } from "@clearing/core";
import type { Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Chips, Field, Group, Groups, Section, T } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { store, useData, useNow, useToday } from "@/data";
import { space } from "@/theme";
import type { StepProps } from "../flow";
import { writePause } from "../save";

const finishOf = (draft: PauseDraft, today: DateKey) =>
  pauseFinish(
    {
      outcome: draft.outcome ?? "left",
      practiceTrip: draft.length === "trip",
      homeSpot: draft.homeSpot.trim(),
      waitUntil: draft.waitUntil,
      verdict: draft.trail.includes("verdict") ? verdictOf(draft) : null,
    },
    today,
  );
export const finishTitle = (draft: PauseDraft, today: DateKey) => finishOf(draft, today).title;

const artFor = ({ length, outcome }: PauseDraft): SpotName => {
  if (outcome === "waiting") return "calendar";
  if (outcome === "took") return "shelf";
  return length === "trip" ? "door" : "hands";
};

/** The one thing to go on to, if there is one. Done is always enough. */
export function useNextThing(draft: PauseDraft): { label: string; route: Href } | null {
  const [data, now, today] = [useData(), useNow(), useToday()];
  const waiting = { label: pauseFinishWaiting, route: "/pause/waiting" as const };
  if (draft.outcome === "waiting") return waiting;
  if (profileOf(data).audience === "me" && isEvening(data, now) && !data.reflections[today]) {
    const { title } = todayWords.action({ kind: "lookBack", route: "", date: today });
    return { label: title, route: `/reflect/${today}` };
  }
  return waitingList(data, today).some((w) => w.due) ? waiting : null;
}

export function FinishStep({ draft, set, earned }: StepProps & { earned: string | null }) {
  const today = useToday();
  // On a short screen the drawing would push the words out of sight.
  const short = useWindowDimensions().height < 760;
  // A quick one was over before it had a name. Asked for when they came to this page without one.
  const [unnamed] = useState(draft.length === "quick" && !draft.item.trim());
  return (
    <>
      {short && unnamed ? null : (
        <View style={styles.art}>
          <Settle>
            <Spot name={artFor(draft)} size={short || unnamed ? 104 : 140} trim />
          </Settle>
        </View>
      )}
      {finishOf(draft, today).body.map((line) => (
        <T key={line}>{line}</T>
      ))}
      {earned ? (
        <Enter index={5}>
          <T tone="gold">{earned}</T>
        </Enter>
      ) : null}
      {unnamed ? <Notes draft={draft} set={set} /> : null}
    </>
  );
}

const TYPING_MS = 700;

/** What it was and where, for their notes. It is saved as they write, so Done is still one tap. */
function Notes({ draft, set }: StepProps) {
  const words = draft.outcome === "waiting" ? pauseWords.notes.waiting : pauseWords.notes;
  const { item, place } = draft;
  const latest = useRef(draft);
  useEffect(() => {
    latest.current = draft;
  });
  useEffect(() => {
    const save = () => {
      const saved = store.getData().pauses[latest.current.id];
      const said = latest.current;
      if (!saved) return;
      if (saved.item === said.item.trim() && saved.place === (said.place ?? "other")) return;
      writePause(said);
    };
    const timer = setTimeout(save, TYPING_MS);
    return () => {
      clearTimeout(timer);
      save();
    };
  }, [item, place]);
  return (
    <View style={styles.notes}>
      <Section title={words.title}>
        <Groups>
          <Field
            label={words.itemLabel}
            placeholder={pauseWords.item.itemPlaceholder}
            value={item}
            onChangeText={(text) => set({ item: text })}
            maxLength={80}
            returnKeyType="done"
          />
          <Group label={words.placeLabel}>
            <Chips
              single
              label={words.placeLabel}
              options={toOptions(placeLabels)}
              value={place ? [place] : []}
              onChange={([where = null]) => set({ place: where })}
            />
          </Group>
        </Groups>
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { alignSelf: "flex-start" },
  notes: { marginTop: space.l },
});
