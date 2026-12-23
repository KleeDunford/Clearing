import { patternWords } from "@clearing/content/patterns";
import type { Breakdown, Pattern, WhenItComesIn } from "@clearing/core";
import { View } from "react-native";
import { T } from "@/components";
import { Bars, Columns } from "./charts/bars";
import { Fold, Section } from "./section";

const words = patternWords.when;
const PARTS = ["weekday", "dayPart", "place", "route"] as const;
type Part = (typeof PARTS)[number];

/** The parts with enough days behind them, in order. */
export const readyParts = (when: WhenItComesIn) => PARTS.filter((part) => when[part].ready);

/**
 * Four findings in words, each with its picture folded underneath. The first one that says
 * something starts open, so the page is not a wall of bars.
 */
export function WhenSection({ when }: { when: WhenItComesIn }) {
  const parts = readyParts(when);
  const top = (part: Part) => {
    const found = when[part] as Pattern<Breakdown<unknown>>;
    return found.ready ? found.top : null;
  };
  const open = parts.find((part) => top(part) !== null) ?? parts[0];
  return (
    <Section title={words.title}>
      <View>
        {parts.map((part, i) => (
          <PartFold key={part} part={part} when={when} startOpen={part === open} first={i === 0} />
        ))}
      </View>
      <T as="small" tone="inkSoft">
        {words.about}
      </T>
    </Section>
  );
}

function PartFold({
  part,
  when,
  ...fold
}: {
  part: Part;
  when: WhenItComesIn;
  startOpen: boolean;
  first: boolean;
}) {
  if (part === "weekday") {
    const { weekday } = when;
    if (!weekday.ready) return null;
    const { title, label, short, summary } = words.weekday;
    return (
      <Fold title={title} finding={summary(weekday.top)} {...fold}>
        <Columns
          top={weekday.top === null ? null : String(weekday.top)}
          short={weekday.counts.map(({ key }) => short(key))}
          bars={weekday.counts.map(({ key, count }) => ({
            key: String(key),
            label: label(key),
            count,
            said: words.row(label(key), count),
          }))}
        />
      </Fold>
    );
  }
  if (part === "dayPart") {
    const { dayPart } = when;
    if (!dayPart.ready) return null;
    const { title, label, hours, summary, missing } = words.dayPart;
    return (
      <Fold title={title} finding={summary(dayPart.top)} {...fold}>
        <Bars
          top={dayPart.top}
          bars={dayPart.counts.map(({ key, count }) => ({
            key,
            label: label(key),
            note: hours(key),
            count,
            said: words.row(`${label(key)}, ${hours(key)}`, count),
          }))}
        />
        <Missing line={missing(dayPart.missing)} />
      </Fold>
    );
  }
  // Place and route are the same picture with different words.
  const found = when[part] as Pattern<Breakdown<string>>;
  if (!found.ready) return null;
  const said = words[part] as {
    title: string;
    label: (key: string) => string;
    summary: (top: string | null) => string;
    missing: (n: number) => string;
  };
  return (
    <Fold title={said.title} finding={said.summary(found.top)} {...fold}>
      <Bars
        top={found.top}
        bars={found.counts.map(({ key, count }) => ({
          key,
          label: said.label(key),
          count,
          said: words.row(said.label(key), count),
        }))}
      />
      <Missing line={said.missing(found.missing)} />
    </Fold>
  );
}

const Missing = ({ line }: { line: string }) =>
  line ? (
    <T as="small" tone="inkSoft">
      {line}
    </T>
  ) : null;
