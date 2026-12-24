import { patternWords as words, ruleIdeas } from "@clearing/content/patterns";
import { REFRAME_CARDS } from "@clearing/content/reframes";
import { ruleAbout, ruleMade } from "@clearing/core";
import type { Data, Finding, Id } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, LinkRow, T, Written } from "@/components";
import type { SpotName } from "@/components/art";
import { Glass } from "@/components/art/glass";
import { useReveal } from "@/components/reveal";
import { useData } from "@/data";
import { gap, space, useDrawing, useTheme } from "@/theme";
import { beliefArt } from "../reframes/thought-page";
import { Chart } from "./charts/chart";
import { Pairs } from "./charts/pairs";
import { DayRows } from "./charts/strokes";
import type { DayRow } from "./charts/strokes";
import { ThenNow } from "./charts/then-now";

/** What a marked thought says. Undefined for one of their own that they have deleted since. */
const thought = (data: Data, id: Id) =>
  data.ownWords[id]?.text ?? REFRAME_CARDS.find((card) => card.id === id)?.title;

/** Whether it can still be said: the thought may be gone. */
export const canSay = (data: Data, f: Finding) =>
  f.code !== "helped" || thought(data, f.reframeId) !== undefined;

/** The sentence, with the names of their rooms in it. A thought stands under its sentence. */
const saying = (data: Data, f: Finding) => words.headline(f, { rooms: data.rooms });

/** Something to know each one by from one time to the next, also when what it says has changed. */
export const keyOf = (f: Finding): string => {
  switch (f.code) {
    case "easier":
    case "harder":
    case "asGuessed":
    case "bothWays":
      return "guess";
    case "noLonger":
      return f.topic;
    case "feeling":
      return `feeling-${f.feeling}`;
    default:
      return f.code;
  }
};

/** The one that is open: a sentence, one small drawing of it, and one thing to do. */
export function OpenFinding({ finding }: { finding: Finding }) {
  const data = useData();
  return (
    <View style={styles.open}>
      <T as="heading">{saying(data, finding)}</T>
      <Inside finding={finding} />
    </View>
  );
}

/** One of the others: what it is about and what it says, and the rest when it's pressed. */
export function FindingRow({ finding }: { finding: Finding }) {
  const data = useData();
  const { color } = useTheme();
  const { row } = useDrawing();
  const [open, setOpen] = useState(false);
  const all = useReveal(open);
  const art = artFor(finding);
  return (
    <View ref={all} role="listitem" style={{ borderBottomWidth: 1, borderBottomColor: color.line }}>
      <LinkRow
        first
        {...(art === "glass"
          ? {
              art: (
                <View style={[styles.glass, { width: row }]}>
                  <Glass level={6} height={row} />
                </View>
              ),
            }
          : { spot: art })}
        title={words.topic(finding)}
        detail={saying(data, finding)}
        right={open ? "chevron-up" : "chevron-down"}
        expanded={open}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <View style={styles.inside}>
          <Inside finding={finding} />
        </View>
      )}
    </View>
  );
}

/** Everything under the sentence. */
function Inside({ finding: f }: { finding: Finding }) {
  const data = useData();
  const router = useRouter();
  const note = words.note(f);
  const action = words.action(f);
  const rule = ruleMade(data, f, ruleIdeas);
  return (
    <>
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
      {rule ? (
        <View style={styles.rule}>
          <T as="label">{words.yourRule}</T>
          <Written>{`“${rule}”`}</Written>
        </View>
      ) : action ? (
        <Button kind="secondary" label={action} onPress={() => router.push(leadsTo(f))} />
      ) : null}
    </>
  );
}

function leadsTo(f: Finding): Href {
  switch (f.code) {
    case "easier":
    case "harder":
    case "asGuessed":
    case "bothWays":
    case "eased":
      return "/sort";
    case "belief":
      return `/reframes?from=patterns&belief=${f.belief}`;
    case "helped":
      return "/reframes?from=patterns";
    default:
      return `/notebook/rule?entry=new&about=${ruleAbout(f)}`;
  }
}

function artFor(f: Finding): SpotName | "glass" {
  switch (f.code) {
    case "feeling":
      return "wave";
    case "rooms":
      return "window";
    case "belief":
      return beliefArt[f.belief];
    case "helped":
      return "page";
    case "place":
      return "bag";
    case "weekday":
    case "dayPart":
      return "lamp";
    case "noLonger":
      return ({ weekday: "lamp", place: "bag", dayPart: "lamp", belief: "scales" } as const)[
        f.topic
      ];
    default:
      return "glass";
  }
}

/** The most rows a drawing of days holds. The days of a week and the parts of a day always fit. */
const MOST_ROWS = 4;

function Drawing({ finding: f }: { finding: Exclude<Finding, { code: "helped" }> }): ReactNode {
  const { label, said, pen, feelingDays } = words;
  switch (f.code) {
    case "easier":
    case "harder":
    case "asGuessed":
    case "bothWays":
      return (
        <Chart
          rows={f.sessions.map((s) => said.guess(s.guess, s.peak))}
          draw={(width) => (
            <Pairs
              width={width}
              pairs={f.sessions.map((s) => [s.guess, s.peak])}
              names={[pen.guess, pen.felt]}
            />
          )}
        />
      );
    case "eased":
      return (
        <Chart
          rows={f.sessions.map((s) => said.eased(s.peak, s.end))}
          draw={(width) => (
            <Pairs
              width={width}
              pairs={f.sessions.map((s) => [s.peak, s.end])}
              names={[pen.felt, pen.end]}
            />
          )}
        />
      );
    case "weekday":
      return <Days counts={f.counts} top={f.weekday} label={label.weekday} />;
    case "place":
      return <Days counts={f.counts} top={f.place} label={label.place} most={MOST_ROWS} />;
    case "dayPart":
      return <Days counts={f.counts} top={f.dayPart} label={label.dayPart} />;
    case "belief":
      return <Days counts={f.counts} top={f.belief} label={label.belief} />;
    case "noLonger":
      switch (f.topic) {
        case "weekday":
          return <Days counts={f.counts} label={label.weekday} />;
        case "place":
          return <Days counts={f.counts} label={label.place} most={MOST_ROWS} />;
        case "dayPart":
          return <Days counts={f.counts} label={label.dayPart} />;
        case "belief":
          return <Days counts={f.counts} label={label.belief} />;
      }
      break;
    case "feeling": {
      const rows: DayRow[] = [
        { key: "those", label: feelingDays.those, ...f.those },
        { key: "others", label: feelingDays.others, ...f.others },
      ].map((r) => ({ ...r, end: words.part(r.days, r.of) }));
      return (
        <Chart
          rows={rows.map((r) => said.part(r.label, r.days, r.of!))}
          draw={(width) => <DayRows width={width} top="those" rows={rows} />}
        />
      );
    }
    case "rooms":
      return <ThenNow rooms={f.rooms} />;
  }
}

/** Days for each kind. Kinds that never came up are left out. */
function Days<K extends string | number>({
  counts,
  top = null,
  label,
  most = Infinity,
}: {
  counts: readonly { key: K; count: number }[];
  top?: K | null;
  label: (key: K) => string;
  most?: number;
}) {
  const shown = counts.filter((c) => c.count > 0).slice(0, most);
  return (
    <Chart
      rows={shown.map((c) => words.said.days(label(c.key), c.count))}
      draw={(width) => (
        <DayRows
          width={width}
          top={top === null ? null : `${top}`}
          rows={shown.map((c) => ({ key: `${c.key}`, label: label(c.key), days: c.count }))}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  open: { gap: space.l },
  // As wide as the drawings of the other rows, so that all the words begin on one line.
  glass: { alignItems: "center" },
  rule: { gap: space.xs },
  inside: { gap: space.l, paddingTop: gap.under, paddingBottom: space.xl },
});
