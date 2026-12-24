import { visitLines } from "@clearing/content/supporter";
import { formatDate, settingsOf } from "@clearing/core";
import {
  anotherWeek,
  hasPlan,
  hasVisitPage,
  lookedAt,
  notesFromVisits,
  visitPage,
  visitStage,
  weekFrom,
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
import { useTheirWords } from "./words";

/** "again": the visit didn't happen, so the same plan needs another day. */
type At = "cover" | "after" | "read" | "write" | "again";

/**
 * /share/visit: their own words from the lessons on one page, to read in the car, or for two people
 * who live together the page for their week. It is changed on the same screen, and
 * /share/visit?write=1 opens on that. How it went is asked at /share/visit?after=1 and nowhere
 * else, so the plan can be read for as long as they like.
 */
export function VisitScreen() {
  const asked = useLocalSearchParams<{ after?: string; write?: string }>();
  const data = useData();
  const page = visitPage(data);
  const { together } = useTheirWords();
  const something = hasVisitPage(page) || notesFromVisits(data).length > 0;
  const wanted: At =
    asked.after && hasPlan(page) ? "after" : asked.write || !something ? "write" : "read";
  // Somebody may be looking on. "How did it go?" shows nothing of theirs by itself.
  const covered = settingsOf(data).discreet && something && wanted !== "after";
  const [first] = useState<At>(() => (covered ? "cover" : wanted));
  const [at, setAt] = useState<At>(first);
  const read = () => setAt("read");
  const notYet = () => {
    if (!together) return setAt("again");
    void commit(anotherWeek(store.getData(), now()));
    read();
  };
  const writing = at === "write" || at === "again";
  return (
    <StepSwap stepKey={at} direction={writing ? "back" : "forward"}>
      {at === "cover" ? (
        <Cover onShow={() => setAt(wanted)} />
      ) : at === "after" ? (
        <AfterVisit onBack={first === "after" ? undefined : read} onKept={read} onNotYet={notYet} />
      ) : writing ? (
        <WriteVisit start={at === "again" ? { ...page, when: "", part: "" } : page} onDone={read} />
      ) : (
        <Read page={page} onChange={() => setAt("write")} onBeen={() => setAt("after")} />
      )}
    </StepSwap>
  );
}

/** With details hidden, one more tap before anything of theirs. */
function Cover({ onShow }: { onShow: () => void }) {
  const { cover } = useTheirWords().visit;
  return (
    <Screen title={cover.title} lede={cover.body} back>
      <Button label={cover.show} onPress={onShow} />
    </Screen>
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
  const { visit: words, today, together } = useTheirWords();
  const { mine, say, notes, after } = words;
  const { offer, sayOffer, putDown, insteadOf, sayPutDown } = visitLines(page, together);
  const planned = hasPlan(page);
  const week = weekFrom(data);
  const day = page.when
    ? words.on(formatDate(page.when), page.part)
    : planned && week
      ? words.from(formatDate(week))
      : "";
  // Its day has been, however long ago.
  const been = !!day && (stage === "after" || stage === "open");
  // A plan with no day on it: reading it is the nearest there is to a visit.
  const undated = planned && !day;
  useEffect(() => {
    const changes = undated ? lookedAt(store.getData(), "visit", now()) : [];
    if (changes.length) void commit(changes);
  }, [undated]);
  return (
    <Screen
      title={been ? words.been : words.title}
      lede={been || !planned ? undefined : words.lede}
      back
      wide
    >
      <Columns>
        <View style={styles.papers}>
          <Paper
            // Between two visits, the line for next time is all there is.
            title={day || (planned ? notes.once : mine.last)}
            tilt={-0.8}
            lines={[
              [planned ? mine.last : "", last?.note],
              [mine.together, page.together],
              [mine.offer, offer],
              [mine.putDown, putDown],
              [mine.forMe, page.forMe],
            ]}
          />
          <Paper
            title={notes.always}
            tilt={0.7}
            lines={[
              [mine.glad, page.glad],
              [mine.cant, page.cant],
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
                {sayPutDown ? <Quote over={say.putDown(insteadOf)}>{sayPutDown}</Quote> : null}
                {offer ? <Quote over={say.ifNo}>{say.no}</Quote> : null}
                <Quote over={say.ifVoices}>{say.voices}</Quote>
              </Quotes>
            </View>
          </Section>
          <View style={styles.foot}>
            <Lines>
              <Line spot="chairs" {...today.say} onPress={() => router.push("/share")} />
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

/** One of the notes: what is only about this visit or week, or what is for every one. */
function Paper({
  title,
  tilt,
  lines,
}: {
  title: string;
  tilt: number;
  lines: [label: string, text?: string][];
}) {
  const written = lines.filter(([, text]) => text);
  if (!written.length) return null;
  return (
    <Taped tilt={tilt} style={styles.paper}>
      <T as="heading">{title}</T>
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
