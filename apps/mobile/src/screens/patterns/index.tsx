import { checkInWords } from "@clearing/content/check-in";
import { patternWords as words } from "@clearing/content/patterns";
import { checkInDue, checkInsOf, checkInTrend, findings, list } from "@clearing/core";
import type { Data, DateKey, Finding as Found } from "@clearing/core";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Columns,
  Empty,
  HelpCorner,
  LinkRow,
  More,
  Screen,
  Section,
  Sections,
  T,
} from "@/components";
import { useData, useToday } from "@/data";
import { gap, space, useWide } from "@/theme";
import { Pairs } from "./charts/pairs";
import { canSay, Finding } from "./finding";
import { stillWaiting, WaitingList } from "./waiting";

/** As many as somebody reads in one go. The rest wait behind "See more". */
const FIRST = 3;

/** What the person's own notes show them: a few sentences, the most useful first. */
export function PatternsScreen() {
  const data = useData();
  const today = useToday();
  const router = useRouter();
  const { found, waiting } = useMemo(
    () => ({
      found: findings(data, today).filter((f) => canSay(data, f)),
      waiting: stillWaiting(data, today),
    }),
    [data, today],
  );
  const written = (["pauses", "sorts", "reflections"] as const).some(
    (name) => list(data, name).length > 0,
  );

  if (!found.length) {
    const says = !written ? words.empty : waiting.length ? words.early : words.even;
    return (
      <Screen title={words.title} end={<HelpCorner />}>
        <Sections>
          <Empty
            art="seedling"
            title={says.title}
            body={says.body}
            example={says !== words.even && <Example />}
          >
            {!written && (
              <Button
                label={words.empty.button}
                onPress={() =>
                  router.push({ pathname: "/reflect/[date]", params: { date: "today" } })
                }
              />
            )}
          </Empty>
          {written && waiting.length > 0 && (
            <Section title={words.waiting}>
              <WaitingList items={waiting} />
            </Section>
          )}
          <CheckInRow data={data} today={today} />
        </Sections>
      </Screen>
    );
  }

  const rest = found.slice(FIRST);
  return (
    <Screen title={words.title} lede={words.lede} end={<HelpCorner />} wide>
      <View style={styles.page}>
        <Findings found={found.slice(0, FIRST)} />
        {(rest.length > 0 || waiting.length > 0) && (
          <More label={words.more} openLabel={words.less}>
            <View style={styles.rest}>
              <Findings found={rest} />
              {waiting.length > 0 && (
                <Section title={words.waiting}>
                  <WaitingList items={waiting} />
                </Section>
              )}
            </View>
          </More>
        )}
        <CheckInRow data={data} today={today} />
      </View>
    </Screen>
  );
}

/** One under the other, or dealt out left and right where there is room for two. */
function Findings({ found }: { found: Found[] }) {
  const { wide } = useWide();
  const show = (some: Found[]) => (
    <View style={styles.findings}>
      {some.map((f) => (
        <Finding key={f.code} finding={f} />
      ))}
    </View>
  );
  if (!found.length) return null;
  if (!wide) return show(found);
  return (
    <Columns between={space.xxl}>
      {show(found.filter((_, i) => i % 2 === 0))}
      {show(found.filter((_, i) => i % 2 === 1))}
    </Columns>
  );
}

/** What one of them looks like, before there are any. */
function Example() {
  return (
    <View style={styles.example}>
      <T as="heading" accessibilityRole="text">
        {words.example}
      </T>
      <View aria-hidden importantForAccessibility="no-hide-descendants">
        <Pairs
          width={EXAMPLE}
          pairs={[
            [7, 4],
            [8, 5],
            [6, 3],
          ]}
        />
      </View>
    </View>
  );
}
const EXAMPLE = 320;

/** The monthly check lives on its own page. It joins this one when the first is due. */
function CheckInRow({ data, today }: { data: Data; today: DateKey }) {
  const router = useRouter();
  const { due, trend } = checkInWords;
  const isDue = checkInDue(data, today);
  if (!isDue && !checkInsOf(data).length) return null;
  const detail = isDue ? due.detail : checkInTrend(data).ready ? trend.title : undefined;
  return (
    <LinkRow
      boxed
      icon="calendar"
      title={due.title}
      detail={detail}
      onPress={() => router.push("/check-in")}
    />
  );
}

const styles = StyleSheet.create({
  page: { gap: gap.section },
  findings: { gap: space.xxl + space.s },
  rest: { gap: gap.section, paddingTop: space.l },
  example: { gap: space.m },
});
