import { history } from "@clearing/content/history";
import {
  daysToRead,
  formatDate,
  isForAnother,
  isPlainDay,
  joinPlainDays,
  leftDays,
  openDays,
} from "@clearing/core";
import type { Data, DateKey, LeftDay, OpenDay, Reflection } from "@clearing/core";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Button, Empty, List, More, Notice, Screen, Section, Sections, useSay } from "@/components";
import { useData, useNow } from "@/data";
import { takeRemoved } from "@/screens/reflect/removed";
import { DayRow, ExampleRow, LeftRow, OpenRow, QuietDays } from "./day-row";

/** Newer months lie open. Older ones are folded under their name, so a long year stays findable. */
const OPEN_MONTHS = 2;

type Row = { date: DateKey; day?: Reflection; open?: OpenDay; left?: LeftDay };

/**
 * Every look-back they have, newest first, and the days that can still be written in their place
 * among them. A day on which something left the house has that line, also when nobody looked back on
 * it. The other days between are not shown, and nothing is counted. Quiet days take one line, and
 * share it with their neighbours, so the days with something to read have the page.
 */
export function HistoryScreen() {
  const router = useRouter();
  const data = useData();
  const open = openDays(data, useNow());
  // Somebody who is here for another person has no Notebook tab. This list is theirs.
  const backTo = isForAnother(data) ? "/" : "/notebook";
  const [removed, setRemoved] = useState<DateKey | null>(null);
  useFocusEffect(useCallback(() => setRemoved(takeRemoved()), []));
  // Until it is written again, the day they deleted is confirmed as gone.
  const gone = removed && !data.reflections[removed] ? history.removed : null;
  useSay(gone);

  const left = leftDays(data);
  const months = monthsWith(daysToRead(data), open, left);
  const notice = gone ? <Notice kind="good">{gone}</Notice> : null;
  if (!Object.keys(data.reflections).length && !open.some(started) && !left.length)
    return (
      <Screen title={history.title} back backTo={backTo}>
        {notice}
        <Empty art="notebook" body={history.empty.body} example={<ExampleRow />}>
          <Button label={history.empty.button} onPress={() => router.push("/reflect/today")} />
        </Empty>
      </Screen>
    );
  return (
    <Screen title={history.title} back backTo={backTo}>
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

/** The months of the list, newest first, with the days that have no look-back put in at their date. */
function monthsWith(
  days: Reflection[],
  open: OpenDay[],
  left: LeftDay[],
): { month: string; rows: Row[] }[] {
  const rows = new Map<DateKey, Row>(days.map((day) => [day.id, { date: day.id, day }]));
  for (const day of left) rows.set(day.date, { date: day.date, left: day });
  for (const day of open) rows.set(day.date, { ...rows.get(day.date), date: day.date, open: day });
  const months = new Map<string, Row[]>();
  for (const row of [...rows.values()].sort((a, b) => (a.date < b.date ? 1 : -1))) {
    const month = row.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), row]);
  }
  return [...months].map(([month, rows]) => ({ month, rows }));
}

const isPlain = (data: Data, { day }: Row) => !!day && isPlainDay(data, day);

function Days({ rows, label }: { rows: Row[]; label: string }) {
  const data = useData();
  return (
    <List label={label}>
      {joinPlainDays(rows, (row) => isPlain(data, row)).map((group) => {
        const [first] = group;
        const { date, day, open, left } = first!;
        if (isPlain(data, first!))
          return <QuietDays key={date} days={group.flatMap((row) => row.day ?? [])} />;
        if (day) return <DayRow key={date} day={day} />;
        return left && !open ? (
          <LeftRow key={date} left={left} />
        ) : (
          <OpenRow key={date} date={date} left={left} started={!!open && started(open)} />
        );
      })}
    </List>
  );
}
