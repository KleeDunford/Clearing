import { OFFERS, PUT_DOWN, supporterToday, visitWords as words } from "@clearing/content/supporter";
import type { Choice } from "@clearing/content/supporter";
import { hasVisitPage, saveVisitPage, visitPage } from "@clearing/core/share";
import type { VisitPage } from "@clearing/core/share";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import {
  Button,
  ChoiceList,
  Columns,
  Field,
  Group,
  Groups,
  Line,
  Lines,
  Screen,
  Section,
  Sections,
  T,
  Taped,
  Written,
} from "@/components";
import { StepSwap } from "@/components/motion";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { gap, space } from "@/theme";
import { Quote, Quotes } from "./quote";

/** Their own words from the lessons on one page, to read in the car. Changed on the same screen. */
export function VisitScreen() {
  const page = visitPage(useData());
  const [writing, setWriting] = useState(!hasVisitPage(page));
  return (
    <StepSwap stepKey={writing ? "write" : "read"} direction={writing ? "back" : "forward"}>
      {writing ? (
        <Write start={page} onDone={() => setWriting(false)} />
      ) : (
        <Read page={page} onChange={() => setWriting(true)} />
      )}
    </StepSwap>
  );
}

const labelOf = (choices: Choice[], value: string) =>
  choices.find((c) => c.value === value && c.say)?.label ?? "";
const sayOf = (choices: Choice[], value: string) => choices.find((c) => c.value === value)?.say;

function Read({ page, onChange }: { page: VisitPage; onChange: () => void }) {
  const router = useRouter();
  const { mine, say } = words;
  const written = [
    [mine.together, page.together],
    [mine.offer, labelOf(OFFERS, page.offer)],
    [mine.glad, page.glad],
    [mine.cant, page.cant],
    [mine.putDown, labelOf(PUT_DOWN, page.putDown)],
  ].filter(([, text]) => text);
  const offer = sayOf(OFFERS, page.offer);
  const putDown = sayOf(PUT_DOWN, page.putDown);
  const instead = labelOf(PUT_DOWN, page.putDown);
  return (
    <Screen title={words.title} lede={words.lede} back wide>
      <Columns>
        {written.length > 0 && (
          <Taped tilt={-0.8} style={styles.paper}>
            {written.map(([label, text]) => (
              <View key={label}>
                <T as="small" tone="inkSoft">
                  {label}
                </T>
                <Written>{text}</Written>
              </View>
            ))}
          </Taped>
        )}
        <Sections>
          <Section title={say.title}>
            <View style={styles.lines}>
              <Quotes>
                <Quote over={say.whenYouWalkIn}>{say.hello}</Quote>
                {offer ? <Quote over={say.offer}>{offer}</Quote> : null}
                {putDown ? <Quote over={say.putDown(instead)}>{putDown}</Quote> : null}
                {offer ? <Quote over={say.ifNo}>{say.no}</Quote> : null}
              </Quotes>
            </View>
          </Section>
          <View style={styles.foot}>
            <Lines>
              <Line spot="chairs" {...supporterToday.say} onPress={() => router.push("/share")} />
            </Lines>
            <Button kind="secondary" label={words.change} onPress={onChange} />
          </View>
        </Sections>
      </Columns>
    </Screen>
  );
}

/** What was picked when there was nothing to pick. Saved as nothing. */
const NONE = "none";

function Write({ start, onDone }: { start: VisitPage; onDone: () => void }) {
  const [page, setPage] = useState(start);
  const { ask } = words;
  const latest = useRef(page);
  const change = (patch: Partial<VisitPage>) => {
    latest.current = { ...latest.current, ...patch };
    setPage(latest.current);
  };
  const save = useMemo(
    () => () => {
      const data = store.getData();
      const { offer, ...rest } = latest.current;
      const next = { ...rest, offer: offer === NONE ? "" : offer };
      const saved = visitPage(data);
      const changed = (Object.keys(saved) as (keyof VisitPage)[]).some(
        (key) => saved[key] !== next[key].trim(),
      );
      if (changed) void commit(saveVisitPage(data, next, now()));
    },
    [],
  );
  const finish = () => {
    save();
    onDone();
  };
  // Leaving by any door keeps what was typed, and so does putting the phone down.
  useEffect(() => {
    const away = AppState.addEventListener("change", (state) => state !== "active" && save());
    return () => {
      away.remove();
      save();
    };
  }, [save]);

  return (
    <Screen
      title={ask.title}
      lede={ask.lede}
      // Opened from their page, so that's where back goes.
      back={hasVisitPage(start) ? finish : true}
      footer={<Button label={ask.done} onPress={finish} />}
    >
      <Groups>
        <Field
          multiline
          {...ask.together}
          value={page.together}
          onChangeText={(together) => change({ together })}
        />
        <Group label={ask.offer}>
          <ChoiceList
            label={ask.offer}
            options={[...OFFERS.map(plain), { value: NONE, label: ask.noOffer }]}
            value={page.offer || null}
            onChange={(offer) => change({ offer })}
          />
        </Group>
        {start.glad ? (
          <Field
            multiline
            label={ask.glad}
            value={page.glad}
            onChangeText={(glad) => change({ glad })}
          />
        ) : null}
        <Field
          multiline
          {...ask.cant}
          value={page.cant}
          onChangeText={(cant) => change({ cant })}
        />
        {start.putDown ? (
          <Group label={ask.putDown}>
            <ChoiceList
              label={ask.putDown}
              options={PUT_DOWN.map(plain)}
              value={page.putDown}
              onChange={(putDown) => change({ putDown })}
            />
          </Group>
        ) : null}
      </Groups>
    </Screen>
  );
}

/** Without the words to say, which come on the page. */
const plain = ({ value, label }: Choice) => ({ value, label });

const styles = StyleSheet.create({
  paper: { padding: space.l, paddingTop: space.xl, gap: space.m },
  lines: { paddingTop: space.xs },
  foot: { gap: gap.group },
});
