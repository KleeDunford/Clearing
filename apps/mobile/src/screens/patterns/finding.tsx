import { patternWords as words, ruleAbout } from "@clearing/content/patterns";
import { REFRAME_CARDS } from "@clearing/content/reframes";
import { roomWords } from "@clearing/content/rooms";
import type { Data, Finding, Id, Place } from "@clearing/core";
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
import { ROOM_ART } from "@/screens/rooms/drawings";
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

const roomOf = (data: Data, f: Finding) => ("roomId" in f ? data.rooms[f.roomId] : undefined);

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
      return "roomId" in f ? f.roomId : f.code;
  }
};

/** The one that is open: a sentence, one small drawing of it, and one thing to do. */
export function OpenFinding({ finding }: { finding: Finding }) {
  const data = useData();
  return (
    <View style={styles.open}>
      <T as="heading">{words.headline(finding, roomOf(data, finding)?.name)}</T>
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
  const room = roomOf(data, finding);
  const art = artFor(finding, data);
  return (
    <View ref={all} role="listitem" style={{ borderBottomWidth: 1, borderBottomColor: color.line }}>
      <LinkRow
        first
        {...(art === "glass" ? { art: <Glass level={6} height={row} /> } : { spot: art })}
        title={room?.name ?? words.topic(finding)}
        detail={words.headline(finding)}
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
      {action ? (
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
    case "roomBetter":
    case "roomHarder":
    case "roomSame":
      return `/room/${f.roomId}`;
    case "belief":
      return `/reframes?from=patterns&belief=${f.belief}`;
    case "helped":
      return "/reframes?from=patterns";
    default:
      return `/notebook/rule?entry=new&about=${ruleAbout(f)}`;
  }
}

const PLACE_ART: Record<Place, SpotName> = {
  shop: "bag",
  online: "phone",
  post: "phone",
  thrift: "priceTag",
  curbside: "door",
  freeTable: "table",
  person: "twoCups",
  home: "armchair",
  other: "bag",
};

function artFor(f: Finding, data: Data): SpotName | "glass" {
  const room = roomOf(data, f);
  if (room) return ROOM_ART[room.kind];
  switch (f.code) {
    case "eased":
      return "wave";
    case "feeling":
      return "window";
    case "place":
      return PLACE_ART[f.place];
    case "belief":
      return beliefArt[f.belief];
    case "helped":
      return "page";
    case "weekday":
      return "calendar";
    case "dayPart":
      return "lamp";
    case "noLonger":
      return { weekday: "calendar", place: "bag", dayPart: "lamp", belief: "hands" }[
        f.topic
      ] as SpotName;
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
    case "bothWays": {
      const last = f.sessions.slice(-3);
      return (
        <Chart
          rows={last.map((s) => said.guess(s.guess, s.peak))}
          draw={(width) => (
            <Pairs
              width={width}
              pairs={last.map((s) => [s.guess, s.peak])}
              names={[pen.guess, pen.felt]}
            />
          )}
        />
      );
    }
    case "eased": {
      const last = f.sessions.slice(-3);
      return (
        <Chart
          rows={last.map((s) => said.eased(s.peak, s.end))}
          draw={(width) => (
            <Pairs
              width={width}
              pairs={last.map((s) => [s.peak, s.end])}
              names={[pen.felt, pen.end]}
            />
          )}
        />
      );
    }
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
    default:
      return (
        <Chart
          rows={[said.then(roomWords.card.use(f.from)), said.now(roomWords.card.use(f.to))]}
          draw={() => <ThenNow from={f.from} to={f.to} />}
        />
      );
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
  inside: { gap: space.l, paddingTop: gap.under, paddingBottom: space.xl },
});
