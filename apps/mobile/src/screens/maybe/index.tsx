import { closedMaybeBoxes, isDueBox, openMaybeBoxes } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeDecidedLine, maybeWords } from "@clearing/content/maybe";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Empty, RowCard, Screen, T, Tap } from "@/components";
import { SteadyPage } from "@/components/steady";
import { useData, useToday } from "@/data";
import { space, useTheme } from "@/theme";

/** /maybe. The boxes whose day has come, the ones still waiting, and what the others showed. */
export function MaybeBoxesScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const open = openMaybeBoxes(data);
  const due = open.filter((b) => isDueBox(b, today));
  const waiting = open.filter((b) => !isDueBox(b, today));
  const decided = closedMaybeBoxes(data);
  const show = (box: MaybeBox) => router.push(`/maybe/${box.id}`);
  const add = () => router.push("/maybe/new");

  if (!open.length && !decided.length)
    return (
      <Screen back title={maybeWords.title}>
        <Empty art="box" title={maybeWords.empty.title} body={maybeWords.empty.body}>
          <Button label={maybeWords.add} onPress={add} />
        </Empty>
      </Screen>
    );

  return (
    <SteadyPage>
      <Screen
        back
        title={maybeWords.title}
        lede={maybeWords.lede}
        footer={
          <Button
            kind={due.length ? "secondary" : "primary"}
            label={maybeWords.add}
            onPress={add}
          />
        }
      >
        {due.length ? (
          <Section title={maybeWords.dueTitle}>
            {due.map((box) => (
              <RowCard
                key={box.id}
                tone="brandWash"
                title={box.label || maybeWords.noName}
                detail={box.where}
                onPress={() => show(box)}
              />
            ))}
          </Section>
        ) : null}
        {waiting.length ? (
          <Section title={maybeWords.waitingTitle}>
            <Lines boxes={waiting} detail={(b) => maybeWords.opensOn(b.revisitOn)} onPress={show} />
          </Section>
        ) : null}
        {decided.length ? (
          <Section title={maybeWords.decidedTitle}>
            <Lines boxes={decided} detail={maybeDecidedLine} onPress={show} />
          </Section>
        ) : null}
      </Screen>
    </SteadyPage>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <T as="heading">{title}</T>
      {children}
    </View>
  );
}

/** Written on the page, with a line between them. */
function Lines({
  boxes,
  detail,
  onPress,
}: {
  boxes: MaybeBox[];
  detail: (box: MaybeBox) => string;
  onPress: (box: MaybeBox) => void;
}) {
  const { color } = useTheme();
  return (
    <View>
      {boxes.map((box) => (
        <Tap
          key={box.id}
          onPress={() => onPress(box)}
          style={[styles.line, { borderTopColor: color.line }]}
        >
          <T as="strong">{box.label || maybeWords.noName}</T>
          <T as="small" tone="inkSoft">
            {detail(box)}
          </T>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s, marginTop: space.s },
  line: { borderTopWidth: 1, paddingVertical: space.m, gap: 2 },
});
