import { patternWords } from "@clearing/content/patterns";
import { REFRAME_CARDS } from "@clearing/content/reframes";
import { whatHelped } from "@clearing/core";
import type { Data, Id } from "@clearing/core";
import { View } from "react-native";
import { T } from "@/components";
import { Finding, Fold, Section } from "./section";

const words = patternWords.helped;
/** The rest are on the page of thoughts, which starts with the ones that helped. */
const SHOWN = 3;

/** What a marked thought says. Null for one of their own that they have deleted since. */
export function thought(data: Data, id: Id): { title: string; body: string } | null {
  const own = data.ownWords[id];
  if (own) return { title: own.text, body: "" };
  return REFRAME_CARDS.find((card) => card.id === id) ?? null;
}

export const helpfulThoughts = (data: Data) =>
  whatHelped(data).flatMap(({ id, times }) => {
    const words = thought(data, id);
    return words ? [{ id, times, ...words }] : [];
  });

/** Their own best thoughts, to read again here. The one that helped most is open. */
export function HelpedSection({ data }: { data: Data }) {
  const shown = helpfulThoughts(data).slice(0, SHOWN);
  return (
    <Section title={words.title}>
      <View>
        {shown.map(({ id, times, title, body }, i) => {
          const about = { title, finding: words.times(times), first: i === 0, quoted: true };
          return body ? (
            <Fold key={id} {...about} startOpen={i === 0}>
              <T>{body}</T>
            </Fold>
          ) : (
            <Finding key={id} {...about} />
          );
        })}
      </View>
    </Section>
  );
}
