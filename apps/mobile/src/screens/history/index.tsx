import { history } from "@clearing/content/history";
import { formatDate, openDays, reflectionsByMonth } from "@clearing/core";
import type { DateKey, OpenDay, Reflection } from "@clearing/core";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Button, Empty, List, More, Notice, Screen, Section, Sections, useSay } from "@/components";
import { useData, useNow } from "@/data";
import { takeRemoved } from "@/screens/reflect/removed";
import { DayRow, ExampleRow, OpenRow } from "./day-row";

/** Newer months lie open. Older ones are folded under their name, so a long year stays findable. */
const OPEN_MONTHS = 2;

type Row = { date: DateKey; day?: Reflection; open?: OpenDay };

/**
 * Every look-back they have, newest first, and the days that can still be written in their place
 * among them. The other days between are not shown, and nothing is counted.
 */
export function HistoryScreen() {
  const router = useRouter();
  const data = useData();
  const open = openDays(data, useNow());
  const [removed, setRemoved] = useState<DateKey | null>(null);
  useFocusEffect(useCallback(() => setRemoved(takeRemoved()), []));
  // Until it is written again, the day they deleted is confirmed as gone.
  const gone = removed && !data.reflections[removed] ? history.removed : null;
  useSay(gone);

  const months = monthsWith(data.reflections, reflectionsByMonth(data), open);
  const notice = gone ? <Notice kind="good">{gone}</Notice> : null;
  if (!months.length || (!Object.keys(data.reflections).length && !open.some(started)))
    return (
      <Screen title={history.title} back backTo="/notebook">
        {notice}
        <Empty
          art="notebook"
          title={history.empty.title}
          body={history.empty.body}
          example={<ExampleRow />}
        >
          <Button label={history.empty.button} onPress={() => router.push("/reflect/today")} />
        </Empty>
      </Screen>
    );
  return (
    <Screen title={history.title} back backTo="/notebook">
      {notice}
      <Sections>
        {months.map(({ month, rows }, i) => {
          const name = formatDate(`${month}-01`, { month: "long", year: "numeric" });
          return i < OPEN_MONTHS ? (
            <Section key={month} title={name}>
              <Days rows={rows} label={name} />
            </Section>
          ) : (
            <More key={month} label={name}>
              <Days rows={rows} label={name} />
            </More>
          );
        })}
      </Sections>
    </Screen>
  );
}

const started = ({ state }: OpenDay) => state !== "blank";

/** The months of the list, with the open days put in at their date. */
function monthsWith(
  saved: Record<DateKey, Reflection>,
  written: { month: string; days: Reflection[] }[],
  open: OpenDay[],
): { month: string; rows: Row[] }[] {
  const months = new Map<string, Row[]>();
  const add = (row: Row) => {
    const month = row.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), row]);
  };
  for (const day of open) add({ date: day.date, day: saved[day.date], open: day });
  for (const { days } of written)
    for (const day of days) if (!open.some((o) => o.date === day.id)) add({ date: day.id, day });
  return [...months]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([month, rows]) => ({ month, rows: rows.sort((a, b) => (a.date < b.date ? 1 : -1)) }));
}

const Days = ({ rows, label }: { rows: Row[]; label: string }) => (
  <List label={label}>
    {rows.map(({ date, day, open }) =>
      day ? (
        <DayRow key={date} day={day} halfChanged={!!open} />
      ) : (
        <OpenRow key={date} date={date} started={!!open && started(open)} />
      ),
    )}
  </List>
);
