import { patternWords } from "@clearing/content/patterns";
import { whatPulls } from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, T, Tap } from "@/components";
import { radius, space, useTheme } from "@/theme";
import { Bars } from "./charts/bars";
import { Section } from "./section";

const words = patternWords.pulls;
const RANGES = [30, 90] as const;

/** Which kinds of thought come up most, in the last month or the last three. */
export function PullsSection({ data, today }: { data: Data; today: DateKey }) {
  const router = useRouter();
  const found = { 30: whatPulls(data, today, 30), 90: whatPulls(data, today, 90) };
  const [range, setRange] = useState<30 | 90>(found[30].ready ? 30 : 90);
  const pulls = found[range].ready ? found[range] : found[90];
  if (!pulls.ready) return null;
  return (
    <Section title={words.title} summary={words.summary(pulls)}>
      {found[30].ready ? (
        <Ranges value={range} onChange={setRange} />
      ) : (
        <T as="small" tone="inkSoft">
          {words.range[90]}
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
          router.push({ pathname: "/reframes", params: pulls.top ? { belief: pulls.top } : {} })
        }
      />
    </Section>
  );
}

function Ranges({ value, onChange }: { value: 30 | 90; onChange: (value: 30 | 90) => void }) {
  const { color } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={words.rangeLabel} style={styles.row}>
      {RANGES.map((range) => {
        const on = range === value;
        return (
          <Tap
            key={range}
            onPress={() => onChange(range)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            style={[
              styles.range,
              {
                backgroundColor: on ? color.brandWash : "transparent",
                borderColor: on ? color.brand : color.line,
              },
            ]}
          >
            <T as="label" tone={on ? "ink" : "inkSoft"}>
              {words.range[range]}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  range: {
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
  },
});
