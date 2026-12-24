import { waitingWords as words } from "@clearing/content/pause";
import { waitingList } from "@clearing/core";
import type { Data, Id, PauseRecord, WaitingThing } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Empty, List, Screen, Section, Sections } from "@/components";
import { useData, useNow, useToday } from "@/data";
import { isAnswered, WaitingRow } from "./waiting-thing";

/** /pause/waiting. The things they gave some time. The ones whose day has come are first. */
export function WaitingScreen() {
  const router = useRouter();
  const data = useData();
  const [now, today] = [useNow(), useToday()];
  const shown = useShown(data, waitingList(data, now));
  const [open, setOpen] = useState<Id | null>(() => shown.find((w) => w.due)?.pause.id ?? null);

  const rows = (due: boolean) =>
    shown.flatMap((w) => {
      const pause: PauseRecord | undefined = data.pauses[w.pause.id];
      if (w.due !== due || !pause) return [];
      const { id } = pause;
      return [
        <WaitingRow
          key={id}
          pause={pause}
          before={w.pause}
          due={due}
          today={today}
          open={open === id}
          onToggle={() => setOpen(open === id ? null : id)}
        />,
      ];
    });
  const [ready, later] = [rows(true), rows(false)];

  if (!ready.length && !later.length)
    return (
      <Screen back>
        <Empty art="priceTag" title={words.empty.title} body={words.empty.body}>
          <Button label={words.empty.start} onPress={() => router.push("/pause")} />
        </Empty>
      </Screen>
    );
  return (
    <Screen title={words.title} lede={words.lede} back>
      <Sections>
        {ready.length ? (
          <Section title={words.dueTitle}>
            <List>{ready}</List>
          </Section>
        ) : null}
        {later.length ? (
          <Section title={words.laterTitle}>
            <List>{later}</List>
          </Section>
        ) : null}
      </Sections>
    </Screen>
  );
}

/**
 * What was waiting when they came in stays where it is, answered or not, so an answer can be seen
 * and changed. A new thing is added at the end. When the day turns while the page is open, what is
 * due then moves up to the ones that are ready.
 */
function useShown(data: Data, waiting: readonly WaitingThing[]): readonly WaitingThing[] {
  const [shown, setShown] = useState(waiting);
  const ids = new Set(shown.map((w) => w.pause.id));
  const due = new Set(waiting.flatMap((w) => (w.due ? [w.pause.id] : [])));
  const turned = (w: WaitingThing) => {
    const pause: PauseRecord | undefined = data.pauses[w.pause.id];
    return !w.due && due.has(w.pause.id) && !!pause && !isAnswered(pause, w.pause);
  };
  const added = waiting.filter((w) => !ids.has(w.pause.id));
  if (added.length || shown.some(turned))
    setShown([...shown.map((w) => (turned(w) ? { ...w, due: true } : w)), ...added]);
  return shown;
}
