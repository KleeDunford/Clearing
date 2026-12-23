import { patternWords as words, ruleAbout } from "@clearing/content/patterns";
import { REFRAME_CARDS } from "@clearing/content/reframes";
import type { Data, Finding as Found, Id } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { LinkRow, T, Written } from "@/components";
import type { IconName } from "@/components";
import { useData } from "@/data";
import { space } from "@/theme";
import { Bars, Columns } from "./charts/bars";
import { Chart } from "./charts/chart";
import { LevelLine } from "./charts/level-line";
import { Pairs } from "./charts/pairs";

/** What a marked thought says. Undefined for one of their own that they have deleted since. */
const thought = (data: Data, id: Id) =>
  data.ownWords[id]?.text ?? REFRAME_CARDS.find((card) => card.id === id)?.title;

/** Whether it can still be said: the room or the thought may be gone. */
export const canSay = (data: Data, f: Found) =>
  f.code === "helped"
    ? thought(data, f.reframeId) !== undefined
    : f.code !== "roomBetter" || !!data.rooms[f.roomId];

/** One thing their notes show: a sentence, one small drawing of it, and one thing to do. */
export function Finding({ finding: f }: { finding: Found }) {
  const data = useData();
  const router = useRouter();
  const { icon, href } = leadsTo(f);
  const note = words.note(f);
  return (
    <View style={styles.finding}>
      <T as="heading">
        {words.headline(f, f.code === "roomBetter" ? data.rooms[f.roomId]?.name : "")}
      </T>
      {f.code === "helped" ? (
        <Written>{`“${thought(data, f.reframeId)}”`}</Written>
      ) : (
        <Drawing finding={f} />
      )}
      {note ? (
        <T as="small" tone="inkSoft">
          {note}
        </T>
      ) : null}
      <LinkRow boxed icon={icon} title={words.action(f)} onPress={() => router.push(href)} />
    </View>
  );
}

function leadsTo(f: Found): { icon: IconName; href: Href } {
  switch (f.code) {
    case "easier":
    case "eased":
    case "harder":
      return { icon: "clock", href: "/sort" };
    case "roomBetter":
      return { icon: "home", href: `/room/${f.roomId}` };
    case "belief":
      return { icon: "message-circle", href: `/reframes?from=patterns&belief=${f.belief}` };
    case "helped":
      return { icon: "message-circle", href: "/reframes?from=patterns" };
    default:
      return f.code === "weekday" && f.isToday
        ? { icon: "pause", href: "/pause" }
        : { icon: "edit-3", href: `/notebook?part=rule&entry=new&about=${ruleAbout(f)}` };
  }
}

/** The most rows a small drawing holds, and the least: one bar by itself compares with nothing. */
const ROWS = { most: 4, least: 2 };

function Drawing({ finding: f }: { finding: Exclude<Found, { code: "helped" }> }) {
  const { label, said } = words;
  switch (f.code) {
    case "easier":
    case "harder":
      return (
        <Chart
          rows={f.sessions.map((s) => said.guess(s.guess, s.peak))}
          draw={(width) => <Pairs width={width} pairs={f.sessions.map((s) => [s.guess, s.peak])} />}
        />
      );
    case "eased":
      return (
        <Chart
          rows={f.sessions.map((s) => said.eased(s.peak, s.end))}
          draw={(width) => <Pairs width={width} pairs={f.sessions.map((s) => [s.peak, s.end])} />}
        />
      );
    case "weekday":
      return (
        <Chart
          rows={f.counts.map((c) => said.days(label.weekday(c.key), c.count))}
          draw={(width) => (
            <Columns
              width={width}
              top={`${f.weekday}`}
              long={f.counts.map((c) => label.weekday(c.key))}
              bars={f.counts.map((c) => ({
                key: `${c.key}`,
                label: label.weekdayShort(c.key),
                value: c.count,
              }))}
            />
          )}
        />
      );
    case "place":
      return <Counted top={f.place} counts={f.counts} label={label.place} />;
    case "dayPart":
      return <Counted top={f.dayPart} counts={f.counts} label={label.dayPart} all />;
    case "belief":
      return <Counted top={f.belief} counts={f.counts} label={label.belief} />;
    case "feeling": {
      const { those, others } = words.feelingDays;
      const sides = [
        { key: "those", label: those, ...f.those },
        { key: "others", label: others, ...f.others },
      ];
      return (
        <Chart
          rows={sides.map((s) => said.part(s.label, s.days, s.of))}
          draw={(width) => (
            <Bars
              width={width}
              top="those"
              whole={1}
              bars={sides.map((s) => ({
                key: s.key,
                label: s.label,
                value: s.days / s.of,
                end: words.part(s.days, s.of),
              }))}
            />
          )}
        />
      );
    }
    case "roomBetter":
      return (
        <Chart
          rows={[said.uses(f.uses)]}
          draw={(width) => (
            <LevelLine
              values={f.uses}
              low={1}
              high={5}
              topWords={words.room.top}
              bottomWords={words.room.bottom}
              width={width}
            />
          )}
        />
      );
  }
}

/** Days for each kind. Kinds that never came up are left out, unless they are parts of one day. */
function Counted<K extends string>({
  counts,
  top,
  label,
  all,
}: {
  counts: readonly { key: K; count: number }[];
  top: K;
  label: (key: K) => string;
  all?: boolean;
}) {
  const shown = all
    ? counts
    : counts.filter((c, i) => c.count > 0 || i < ROWS.least).slice(0, ROWS.most);
  return (
    <Chart
      rows={shown.map((c) => words.said.days(label(c.key), c.count))}
      draw={(width) => (
        <Bars
          width={width}
          top={top}
          bars={shown.map((c) => ({ key: c.key, label: label(c.key), value: c.count }))}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({ finding: { gap: space.m } });
