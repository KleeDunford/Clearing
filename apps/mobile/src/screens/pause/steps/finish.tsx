import { pauseFinish, pauseFinishDone, pauseFinishWaiting } from "@clearing/content/pause";
import { today as todayWords } from "@clearing/content/today";
import { isEvening, profileOf, verdictOf, waitingList } from "@clearing/core";
import type { Data, DateKey, Ms, PauseDraft } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, T } from "@/components";
import { Spot } from "@/components/art";
import type { SpotName } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { useData, useNow, useToday } from "@/data";
import { space } from "@/theme";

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
  return length === "trip" ? "hands" : "path";
};

/** The one thing to go on to, if there is one. Done is always enough. */
function nextThing(
  data: Data,
  draft: PauseDraft,
  now: Ms,
  today: DateKey,
): { label: string; route: Href } | null {
  const waiting = { label: pauseFinishWaiting, route: "/pause/waiting" as const };
  if (draft.outcome === "waiting") return waiting;
  if (profileOf(data).audience === "me" && isEvening(data, now) && !data.reflections[today]) {
    const { title } = todayWords.action({ kind: "lookBack", route: "", date: today });
    return { label: title, route: `/reflect/${today}` };
  }
  return waitingList(data, today).some((w) => w.due) ? waiting : null;
}

export function FinishStep({ draft, earned }: { draft: PauseDraft; earned: string | null }) {
  const today = useToday();
  // On a short screen the drawing would push the words out of sight.
  const short = useWindowDimensions().height < 760;
  return (
    <>
      <View style={styles.art}>
        <Settle>
          <Spot name={artFor(draft)} size={short ? 120 : 168} />
        </Settle>
      </View>
      {finishOf(draft, today).body.map((line) => (
        <T key={line}>{line}</T>
      ))}
      {earned ? (
        <Enter index={5}>
          <T tone="gold">{earned}</T>
        </Enter>
      ) : null}
    </>
  );
}

export function FinishFooter({ draft, onDone }: { draft: PauseDraft; onDone: () => void }) {
  const router = useRouter();
  const next = nextThing(useData(), draft, useNow(), useToday());
  return (
    <>
      <Button label={pauseFinishDone} onPress={onDone} />
      {next ? (
        <Button kind="secondary" label={next.label} onPress={() => router.replace(next.route)} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: "center", paddingVertical: space.l },
});
