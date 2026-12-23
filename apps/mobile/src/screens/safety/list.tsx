import { safetyWords } from "@clearing/content/safety";
import { safetySteps, supportNeeded } from "@clearing/core";
import type { SafetyState, SafetyStep } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, HelpLink, Icon, More, Notice, Screen, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { space, useTheme } from "@/theme";

const words = safetyWords.list;

/** The safety list: what to fix first, then what to look at, then what is fine. */
export function SafetyList() {
  const router = useRouter();
  const data = useData();
  const steps = safetySteps(data);
  const having = (...states: SafetyState[]) => steps.filter((s) => states.includes(s.state));
  const [first, ...problems] = having("problem");
  const unsure = having("unsure");
  const unasked = having("unanswered");
  const settled = having("fixed", "ok", "na");
  const reason = supportNeeded(data)[0];

  return (
    <Screen
      back
      title={words.title}
      lede={words.summary(having("problem").length, unsure.length + unasked.length)}
    >
      {settled.length === steps.length ? (
        <View style={styles.art}>
          <Spot name="lamp" size={140} />
        </View>
      ) : null}
      {first ? (
        <Card>
          <T as="label" tone="gold">
            {words.state.problem}
          </T>
          <T as="heading">{safetyWords.items[first.item].name}</T>
          <T>{safetyWords.items[first.item].fixes[0]}</T>
          <Button label={words.start} onPress={() => router.push(`/safety?item=${first.item}`)} />
        </Card>
      ) : null}
      {problems.length ? <Group label={words.then} steps={problems} /> : null}
      {unsure.length ? <Group label={words.state.unsure} steps={unsure} /> : null}
      {unasked.length ? (
        <View style={styles.group}>
          <T as="label" tone="inkSoft">
            {words.state.unanswered}
          </T>
          <T>{unasked.map((s) => safetyWords.items[s.item].name).join(", ")}</T>
          <Button
            kind={first ? "secondary" : "primary"}
            label={words.carryOn}
            onPress={() => router.push("/safety?ask=rest")}
          />
        </View>
      ) : null}
      {reason ? (
        <Notice kind="help" title={safetyWords.support.title}>
          <T>{safetyWords.support.reasons[reason]}</T>
          <T>{safetyWords.support.body}</T>
          <Button
            kind="secondary"
            label={safetyWords.support.button}
            onPress={() => router.push("/help")}
          />
        </Notice>
      ) : null}
      {settled.length ? (
        <More label={words.settled}>
          <Group steps={settled} />
        </More>
      ) : null}
      {unasked.length ? null : (
        <Button kind="quiet" label={words.again} onPress={() => router.push("/safety?ask=all")} />
      )}
      {reason ? null : <HelpLink />}
    </Screen>
  );
}

/** Names on paper, each opening its own page. The state is said in words, not in colour. */
function Group({ label, steps }: { label?: string; steps: readonly SafetyStep[] }) {
  const router = useRouter();
  const { color } = useTheme();
  return (
    <View>
      {label ? (
        <T as="label" tone="inkSoft">
          {label}
        </T>
      ) : null}
      {steps.map(({ item, state }) => (
        <Tap
          key={item}
          onPress={() => router.push(`/safety?item=${item}`)}
          accessibilityLabel={`${safetyWords.items[item].name}. ${words.state[state]}`}
          style={[styles.row, { borderBottomColor: color.line }]}
        >
          <View style={styles.words}>
            <T as="strong">{safetyWords.items[item].name}</T>
            {label ? null : (
              <T as="small" tone="inkSoft">
                {words.state[state]}
              </T>
            )}
          </View>
          <Icon name="chevron-right" color={color.inkQuiet} />
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { alignItems: "center", paddingVertical: space.l },
  group: { gap: space.s },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    minHeight: 60,
    paddingVertical: space.s,
    borderBottomWidth: 1,
  },
  /** The name, and where it stands beside it or, when that doesn't fit, under it. */
  words: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    columnGap: space.m,
  },
});
