import { patternWords } from "@clearing/content/patterns";
import { whatPulls } from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Chips, T } from "@/components";
import { Bars } from "./charts/bars";
import { Section } from "./section";

const words = patternWords.pulls;
const RANGES = ([30, 90] as const).map((value) => ({ value, label: words.range[value] }));

/** Which kinds of thought come up most, in the last month or the last three. */
export function PullsSection({ data, today }: { data: Data; today: DateKey }) {
  const router = useRouter();
  const [picked, setPicked] = useState<30 | 90>(30);
  const month = whatPulls(data, today, 30);
  const all = whatPulls(data, today, 90);
  if (!all.ready) return null;
  const range = month.ready ? picked : 90;
  const pulls = month.ready && range === 30 ? month : all;
  // In the first month both hold the same days, and a switch that changes nothing only puzzles.
  const differ = month.ready && month.days !== all.days;
  return (
    <Section title={words.title} summary={words.summary(pulls)}>
      {differ ? (
        <Chips
          single
          label={words.rangeLabel}
          options={RANGES}
          value={[range]}
          // Tapping the one that is on would clear it, and there is always one on.
          onChange={([next = range]) => setPicked(next)}
        />
      ) : (
        <T as="small" tone="inkSoft">
          {words.range[range]}
        </T>
      )}
      <Bars
        top={pulls.top}
        bars={pulls.counts.map(({ key, count }) => ({
          key,
          label: words.label(key),
          count,
          said: words.row(key, count),
        }))}
      />
      <T as="small" tone="inkSoft">
        {words.about}
      </T>
      <Button
        kind="secondary"
        label={words.button}
        onPress={() =>
          router.push({
            pathname: "/reframes",
            params: { from: "patterns", ...(pulls.top && { belief: pulls.top }) },
          })
        }
      />
    </Section>
  );
}
