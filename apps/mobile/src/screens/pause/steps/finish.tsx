import { pauseFinish, pauseFinishDone, pauseFinishWaiting } from "@clearing/content/pause";
import { today as todayWords } from "@clearing/content/today";
import { isEvening, profileOf, verdictOf, waitingList } from "@clearing/core";
import type { Data, DateKey, Ms, PauseDraft } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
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
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const next = nextThing(data, draft, useNow(), today);
  return (
    <>
      <View style={styles.art}>
        <Settle>
          <Spot name={artFor(draft)} size={168} />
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
      <View style={styles.buttons}>
        <Button
          label={pauseFinishDone}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        />
        {next ? (
          <Button kind="secondary" label={next.label} onPress={() => router.replace(next.route)} />
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: "center", paddingVertical: space.l },
  buttons: { gap: space.s, marginTop: "auto", paddingTop: space.l },
});
