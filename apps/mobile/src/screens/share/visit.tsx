import { supporterToday, visitLines, visitWords as words } from "@clearing/content/supporter";
import { formatDate } from "@clearing/core";
import {
  hasPlan,
  hasVisitPage,
  lookedAt,
  notesFromVisits,
  visitPage,
  visitStage,
} from "@clearing/core/share";
import type { VisitPage } from "@clearing/core/share";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  Columns,
  Line,
  Lines,
  More,
  Screen,
  Section,
  Sections,
  T,
  Taped,
  Written,
} from "@/components";
import { StepSwap } from "@/components/motion";
import { commit, store, useData, useNow } from "@/data";
import { now } from "@/services/clock";
import { gap, space } from "@/theme";
import { Quote, Quotes } from "./quote";
import { AfterVisit } from "./visit-after";
import { WriteVisit } from "./visit-write";

/** "again": the visit didn't happen, so the same plan needs another day. */
type At = "after" | "read" | "write" | "again";

/**
 * /share/visit: their own words from the lessons on one page, to read in the car. It is changed on
 * the same screen. Once the visit has been, it asks how it went (/share/visit?after=1).
 */
export function VisitScreen() {
  const { after } = useLocalSearchParams<{ after?: string }>();
  const data = useData();
  const page = visitPage(data);
  const been = visitStage(data, useNow()) === "after" || (!!after && hasPlan(page));
  const [first] = useState<At>(() =>
    been ? "after" : hasVisitPage(page) || notesFromVisits(data).length ? "read" : "write",
  );
  const [at, setAt] = useState<At>(first);
  const read = () => setAt("read");
  const writing = at === "write" || at === "again";
  return (
    <StepSwap stepKey={at} direction={writing ? "back" : "forward"}>
      {at === "after" ? (
        <AfterVisit
          onBack={first === "after" ? undefined : read}
          onKept={read}
          onNotYet={() => setAt("again")}
        />
      ) : writing ? (
        <WriteVisit start={at === "again" ? { ...page, when: "", part: "" } : page} onDone={read} />
      ) : (
        <Read page={page} onChange={() => setAt("write")} onBeen={() => setAt("after")} />
      )}
    </StepSwap>
  );
}

function Read({
  page,
  onChange,
  onBeen,
}: {
  page: VisitPage;
  onChange: () => void;
  onBeen: () => void;
}) {
  const router = useRouter();
  const data = useData();
  const stage = visitStage(data, useNow());
  const [last, ...earlier] = notesFromVisits(data);
  const { mine, say, notes, after } = words;
  const { offer, sayOffer, putDown, sayPutDown } = visitLines(page);
  // A plan with no day on it: reading it is the nearest there is to a visit.
  const planned = hasPlan(page);
  const undated = planned && !page.when;
  useEffect(() => {
    const changes = undated ? lookedAt(store.getData(), "visit", now()) : [];
    if (changes.length) void commit(changes);
  }, [undated]);
  return (
    <Screen title={words.title} lede={words.lede} back wide>
      <Columns>
        <View style={styles.papers}>
          <Paper
            // Between two visits, the line for next time is all there is.
            title={planned ? notes.once : mine.last}
            when={page.when ? words.on(formatDate(page.when), page.part) : ""}
            tilt={-0.8}
            lines={[
              [planned ? mine.last : "", last?.note],
              [mine.together, page.together],
              [mine.offer, offer],
              [mine.leave, page.leave],
            ]}
          />
          <Paper
            title={notes.always}
            tilt={0.7}
            lines={[
              [mine.glad, page.glad],
              [mine.cant, page.cant],
              [mine.putDown, putDown],
            ]}
          />
          {earlier.length ? (
            <More label={after.earlier}>
              {earlier.map(({ on, note }, i) => (
                <View key={i}>
                  <T as="small" tone="inkSoft">
                    {formatDate(on)}
                  </T>
                  <T>{note}</T>
                </View>
              ))}
            </More>
          ) : null}
        </View>
        <Sections>
          <Section title={say.title}>
            <View style={styles.lines}>
              <Quotes>
                <Quote over={say.whenYouWalkIn}>{say.hello}</Quote>
                {sayOffer ? <Quote over={say.offer}>{sayOffer}</Quote> : null}
                {sayPutDown ? <Quote over={say.putDown(putDown)}>{sayPutDown}</Quote> : null}
                {offer ? <Quote over={say.ifNo}>{say.no}</Quote> : null}
                <Quote over={say.ifVoices}>{say.voices}</Quote>
              </Quotes>
            </View>
          </Section>
          <View style={styles.foot}>
            <Lines>
              <Line spot="chairs" {...supporterToday.say} onPress={() => router.push("/share")} />
              {planned && stage !== "coming" ? (
                <Line spot="twoCups" title={after.title} detail={after.detail} onPress={onBeen} />
              ) : null}
            </Lines>
            <Button
              kind={planned ? "secondary" : "primary"}
              label={planned ? words.change : words.make}
              onPress={onChange}
            />
          </View>
        </Sections>
      </Columns>
    </Screen>
  );
}

/** One of the notes: what is only about this visit, or what is for every one. */
function Paper({
  title,
  when,
  tilt,
  lines,
}: {
  title: string;
  when?: string;
  tilt: number;
  lines: [label: string, text?: string][];
}) {
  const written = lines.filter(([, text]) => text);
  if (!written.length && !when) return null;
  return (
    <Taped tilt={tilt} style={styles.paper}>
      <View>
        <T as="heading">{title}</T>
        {when ? <T>{when}</T> : null}
      </View>
      {written.map(([label, text]) => (
        <View key={label}>
          {label ? (
            <T as="small" tone="inkSoft">
              {label}
            </T>
          ) : null}
          <Written>{text}</Written>
        </View>
      ))}
    </Taped>
  );
}

const styles = StyleSheet.create({
  papers: { gap: gap.group },
  paper: { padding: space.l, paddingTop: space.xl, gap: space.m },
  lines: { paddingTop: space.xs },
  foot: { gap: gap.group },
});
