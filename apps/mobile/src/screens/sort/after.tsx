import { sortNext, sortToEnd } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { isStillHard, pileLabels, sortWords } from "@clearing/content/sort";
import { StyleSheet, View } from "react-native";
import { Button, Chips, HelpLink, Notice, RatingTen, T } from "@/components";
import { space } from "@/theme";
import { Question } from "./question";
import type { StepProps } from "./session";

const words = sortWords.after;

export function AfterStep({ draft, edit }: StepProps) {
  return (
    <View style={styles.step}>
      <Question label={words.peakLabel}>
        <RatingTen
          label={words.peakLabel}
          low={words.low}
          high={words.high}
          value={draft.peak}
          onChange={(peak) => edit({ peak })}
        />
      </Question>
      <Question label={words.endLabel}>
        <RatingTen
          label={words.endLabel}
          low={words.low}
          high={words.high}
          value={draft.end}
          onChange={(end) => edit({ end })}
        />
        {isStillHard(draft.end) ? (
          <Notice kind="help">
            <T>{words.stillHard}</T>
            <HelpLink label={words.helpLink} />
          </Notice>
        ) : null}
      </Question>
      <Question label={words.pilesLabel}>
        <Chips
          label={words.pilesLabel}
          options={toOptions(pileLabels)}
          value={draft.piles}
          onChange={(piles) => edit({ piles })}
        />
      </Question>
    </View>
  );
}

export function AfterFooter({ move }: StepProps) {
  return (
    <>
      <Button label={sortWords.next} onPress={() => move(sortNext)} />
      <Button kind="quiet" label={words.toEnd} onPress={() => move(sortToEnd)} />
    </>
  );
}

const styles = StyleSheet.create({ step: { gap: space.xl } });
