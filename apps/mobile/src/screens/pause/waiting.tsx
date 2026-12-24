import { maybeWords } from "@clearing/content/maybe";
import { waitingWords as words } from "@clearing/content/pause";
import { comesUpOn, isDueBox, whatsWaiting } from "@clearing/core";
import type { Data, Id, Leaving, PauseRecord, WaitingThing } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Empty, Line, Lines, List, Screen, Section, Sections } from "@/components";
import { useData, useNow, useToday } from "@/data";
import { LeavingRow } from "./leaving";
import { isAnswered, WaitingRow } from "./waiting-thing";

/**
 * /pause/waiting. What's waiting: the things they gave some time, the ones whose day has come first,
 * then what is to leave the house, and the Maybe boxes. Each has its day, and can be answered here or
 * given another one.
 */
export function WaitingScreen() {
  const router = useRouter();
  const data = useData();
  const [now, today] = [useNow(), useToday()];
  const all = whatsWaiting(data, now);
  const shown = useShown(data, all.toDecide);
  const leaving = useLeaving(all.leaving);
  const [open, setOpen] = useState<Id | null>(() => shown.find((w) => w.due)?.pause.id ?? null);
  const toggle = (id: Id) => () => setOpen(open === id ? null : id);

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
          onToggle={toggle(id)}
        />,
      ];
    });
  const lists = [
    { title: words.dueTitle, rows: rows(true) },
    { title: words.laterTitle, rows: rows(false) },
    {
      title: words.leavingTitle,
      rows: leaving.map((it) => (
        <LeavingRow
          key={keyOf(it)}
          leaving={it}
          today={today}
          open={open === keyOf(it)}
          onToggle={toggle(keyOf(it))}
        />
      )),
    },
  ].filter((list) => list.rows.length);

  if (!lists.length && !all.boxes.length)
    return (
      <Screen back title={words.title}>
        <Empty art="priceTag" title={words.empty.title} body={words.empty.body} />
      </Screen>
    );
  return (
    <Screen title={words.title} back>
      <Sections>
        {lists.map((list) => (
          <Section key={list.title} title={list.title}>
            <List>{list.rows}</List>
          </Section>
        ))}
        {all.boxes.length ? (
          <Section title={words.boxesTitle}>
            <Lines>
              {all.boxes.map((box) => (
                <Line
                  key={box.id}
                  title={box.label || maybeWords.noName}
                  detail={
                    isDueBox(box, today)
                      ? maybeWords.dueTitle
                      : maybeWords.opensOn(comesUpOn(box), today)
                  }
                  onPress={() => router.push(`/maybe/${box.id}`)}
                />
              ))}
            </Lines>
          </Section>
        ) : null}
      </Sections>
    </Screen>
  );
}

const keyOf = ({ from, id }: Leaving) => `${from}:${id}`;

/** What was leaving when the page opened stays on it, with what they said. New ones come after. */
function useLeaving(now: readonly Leaving[]): Leaving[] {
  const [shown, setShown] = useState<Leaving[]>([...now]);
  const known = new Set(shown.map(keyOf));
  const added = now.filter((it) => !known.has(keyOf(it)));
  if (!added.length) return shown;
  const all = [...shown, ...added];
  setShown(all);
  return all;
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
