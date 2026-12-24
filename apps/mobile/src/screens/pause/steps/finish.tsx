import {
  pauseFinish,
  pauseFinishWaiting,
  pauseWords,
  placeLabels,
  toOptions,
} from "@clearing/content/pause";
import { today as todayWords } from "@clearing/content/today";
import {
  answersOf,
  isEvening,
  pauseVerdict,
  profileOf,
  settingsOf,
  waitingList,
  weekdayOf,
} from "@clearing/core";
import type { Data, DateKey, PauseDraft } from "@clearing/core";
import type { Href } from "expo-router";
import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Chips, Field, Group, Groups, More, Section, T } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { store, useData, useNow, useToday } from "@/data";
import { space, useDrawing } from "@/theme";
import type { StepProps } from "../flow";
import { MakeRoom } from "../make-room";
import { writePause } from "../save";
import { useSaved } from "../use-saved";

/** The evening reminder on that day, where this device can give one and it is on. */
function reminderOn(data: Data, date: DateKey | null): string | null {
  const { on, time, weekdays } = settingsOf(data).reminder;
  return Platform.OS !== "web" && on && date && weekdays.includes(weekdayOf(date)) ? time : null;
}

const finishOf = (draft: PauseDraft, today: DateKey) =>
  pauseFinish(
    {
      outcome: draft.outcome ?? "left",
      practiceTrip: draft.length === "trip",
      homeSpot: draft.homeSpot.trim(),
      waitUntil: draft.waitUntil,
      waitFrom: draft.waitFrom ?? undefined,
      verdict: pauseVerdict(draft)?.verdict ?? null,
      answers: answersOf(draft),
    },
    today,
    reminderOn(store.getData(), draft.waitUntil),
  );
export const finishTitle = (draft: PauseDraft, today: DateKey) => finishOf(draft, today).title;

const artFor = ({ length, outcome }: PauseDraft): SpotName => {
  if (outcome === "waiting") return "priceTag";
  if (outcome === "took") return "shelf";
  return length === "trip" ? "emptyBag" : "hands";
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
  return waitingList(data, now).some((w) => w.due) ? waiting : null;
}

export function FinishStep({ draft, set, earned }: StepProps & { earned: string | null }) {
  const today = useToday();
  const { spot } = useDrawing();
  // A quick one was over before it had a name. Asked for when they came to this page without one.
  const [unnamed] = useState(draft.length === "quick" && !draft.item.trim());
  const noSpot = draft.outcome === "took" && answersOf(draft).whereLive === "no";
  return (
    <>
      <View style={styles.art}>
        <Settle>
          <Spot name={artFor(draft)} size={spot} trim />
        </Settle>
      </View>
      {finishOf(draft, today).body.map((line) => (
        <T key={line}>{line}</T>
      ))}
      {noSpot ? <MakeRoom pauseId={draft.id} /> : null}
      {earned ? (
        <Enter index={5}>
          <T tone="gold">{earned}</T>
        </Enter>
      ) : null}
      {unnamed ? <Notes draft={draft} set={set} /> : null}
    </>
  );
}

/** What it was and where, for their notes. It is saved as they write, so Done is still one tap. */
function Notes({ draft, set }: StepProps) {
  const waits = draft.outcome === "waiting";
  const words = waits ? pauseWords.notes.waiting : pauseWords.notes;
  const { item, place } = draft;
  useSaved(() => {
    const saved = store.getData().pauses[draft.id];
    if (!saved) return;
    if (saved.item === item.trim() && (saved.placeSkipped ? null : saved.place) === place) return;
    writePause(draft);
  }, `${item}|${place}`);
  // It decides what is asked about a thing that waits. For the others it is only for their notes.
  const [open] = useState(waits || place !== null);
  const where = (
    <Chips
      single
      label={words.placeLabel}
      options={toOptions(placeLabels)}
      value={place ? [place] : []}
      onChange={([picked = null]) => set({ place: picked })}
    />
  );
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
          {open ? (
            <Group label={words.placeLabel}>{where}</Group>
          ) : (
            <More label={words.placeLabel}>{where}</More>
          )}
        </Groups>
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { alignSelf: "flex-start" },
  notes: { marginTop: space.l },
});
