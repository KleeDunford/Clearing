import type { Whose } from "@clearing/content/supporter";
import { someoneForMe } from "@clearing/core/share";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Chips, More, Screen, Section, Sections, T, useReveal } from "@/components";
import { Spot } from "@/components/art";
import { useData } from "@/data";
import { Items } from "@/screens/course/blocks/reading";
import { space, useDrawing } from "@/theme";
import { Quote } from "./quote";
import { useTheirWords } from "./words";

/**
 * /share/throwing: for whoever stands there with a bag in one hand. One question, and what else the
 * hour could be. Nothing is kept: whose things they looked at is nobody's business.
 */
export function ThrowingScreen() {
  const words = useTheirWords().throwing;
  const { whose, over, spoiled, hour, mend } = words;
  const name = someoneForMe(useData());
  const { spot } = useDrawing();
  const [picked, setPicked] = useState<Whose | null>(null);
  const answer = whose.answers.find(({ value }) => value === picked);
  const shown = useReveal(!!picked);
  return (
    <Screen title={words.title} back>
      <Spot name="hands" size={spot} trim />
      <Sections>
        <Section title={whose.question}>
          <Chips
            single
            label={whose.question}
            options={whose.answers}
            value={picked ? [picked] : []}
            onChange={([value]) => setPicked(value ?? null)}
          />
          {/* Here before its words are, or a screen reader won't notice them arrive. */}
          <View ref={shown} accessibilityLiveRegion="polite" style={styles.answer}>
            {answer ? <T>{answer.reply}</T> : null}
            {answer?.ask ? (
              <>
                <View role="list">
                  <Quote over={over}>{answer.ask}</Quote>
                </View>
                <T tone="inkSoft">{spoiled}</T>
              </>
            ) : null}
          </View>
        </Section>
        {/* Their own bag needs nothing in its place, and there is nothing to mend. */}
        {picked === "mine" ? null : (
          <Section title={hour.title}>
            <Items
              block={{
                type: "items",
                items: [hour.own, name ? hour.person(name) : hour.call, hour.out],
              }}
            />
          </Section>
        )}
        {picked === "mine" ? null : (
          <More label={mend.title}>
            <Items block={{ type: "items", numbered: true, items: mend.steps }} />
          </More>
        )}
      </Sections>
    </Screen>
  );
}

const styles = StyleSheet.create({ answer: { gap: space.m, marginTop: space.s } });
