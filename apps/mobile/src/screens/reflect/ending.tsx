import { glade, rewardLine, visitorWords, visitText } from "@clearing/content/glade";
import { reflect } from "@clearing/content/reflect";
import { closingFor, followOn, lineFor, rewardSummary } from "@clearing/core";
import type { Data, DateKey, ReflectionDraft, Visit } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Icon, RowCard, T, Tap } from "@/components";
import { Spot } from "@/components/art";
import { Enter, Settle } from "@/components/motion";
import { useData } from "@/data";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { radius, space, useTheme } from "@/theme";
import { Later } from "./later";
import { Quote } from "./quote";
import { Spring } from "./spring";

/** The visitor this look-back brought, the one with a story first. Null after a change to an old one. */
export function broughtBy(before: Data | null, data: Data, date: DateKey): Visit | null {
  const [first] = before ? rewardSummary(before, data).visitors : [];
  return (first && isVisitor(first) && data.visits[`${date}:${first}`]) || null;
}

/** The end of the evening: a few words for this kind of day, and then what it did in the clearing. */
export function Ending({
  draft,
  before,
  visit,
}: {
  draft: ReflectionDraft;
  before: Data | null;
  visit: Visit | null;
}) {
  const router = useRouter();
  const { color } = useTheme();
  const data = useData();
  const brought = before ? rewardLine(rewardSummary(before, data)) : "";
  const { kind, route } = followOn(draft);
  const { help, reframes } = reflect.followOn;
  return (
    <>
      <T as="heading">{lineFor(reflect.closing.lines[closingFor(draft)], draft.id)}</T>
      {/* On a heavy evening this comes before anything else, and doesn't wait to be scrolled to. */}
      {kind === "help" && (
        <Tap onPress={() => router.push("/help")} style={styles.help}>
          <Icon name="life-buoy" color={color.brand} />
          <T as="button" tone="brand" style={styles.helpText}>
            {help.title}
          </T>
        </Tap>
      )}
      {brought ? (
        <View style={styles.clearing}>
          <Settle>
            <Spring />
          </Settle>
          <Later at={1100}>
            <T tone="inkSoft" center>
              {brought}
            </T>
          </Later>
          {visit && (
            <Later at={1700}>
              <Guest visit={visit} />
            </Later>
          )}
        </View>
      ) : (
        <Settle>
          <Spot name="notebook" size={140} />
        </Settle>
      )}
      {kind === "reframes" && (
        <Enter index={2}>
          <RowCard
            title={reframes.title}
            detail={reframes.detail}
            icon="message-circle"
            onPress={() => router.push(route as Href)}
          />
        </Enter>
      )}
    </>
  );
}

/** Who came, and the first thing they say. The words go under the portrait when there's no room beside it. */
function Guest({ visit }: { visit: Visit }) {
  const { textScale } = useTheme();
  const id = visit.visitorId;
  if (!isVisitor(id)) return null;
  return (
    <View style={styles.guest}>
      <VisitorPortrait id={id} size={88} />
      <View style={[styles.speech, { flexBasis: 190 * textScale }]}>
        <T as="label">{visitorWords(id).name}</T>
        <Quote>{`“${opening(visitText(visit))}”`}</Quote>
      </View>
    </View>
  );
}

/** The first sentence of what they say, or two when the first is as short as "Good evening." */
function opening(text: string): string {
  const [first = text, second = ""] = text.split(/(?<=[.?!]['’”]?) /);
  return first.length < 30 && second ? `${first} ${second}` : first;
}

export function Goodnight({ visit, onDone }: { visit: Visit | null; onDone: () => void }) {
  const router = useRouter();
  if (!visit) return <Button label={reflect.closing.done} onPress={onDone} />;
  return (
    <>
      <Button
        label={glade.visitors.listen(visit.visitorId)}
        onPress={() => router.dismissTo("/glade")}
      />
      <Button label={reflect.closing.done} kind="quiet" onPress={onDone} />
    </>
  );
}

const styles = StyleSheet.create({
  help: { flexDirection: "row", alignItems: "center", gap: space.s, borderRadius: radius.field },
  helpText: { flexShrink: 1 },
  clearing: { gap: space.l },
  guest: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: space.l,
    rowGap: space.m,
  },
  speech: { flexGrow: 1, flexShrink: 1, gap: 2 },
});
