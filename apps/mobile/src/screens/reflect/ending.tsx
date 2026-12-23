import { glade, rewardLine, visitorWords } from "@clearing/content/glade";
import { reflect } from "@clearing/content/reflect";
import { closingFor, followOn, lineFor, rewardSummary } from "@clearing/core";
import type { Data, DateKey, ReflectionDraft, Visit } from "@clearing/core";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, T, Tap } from "@/components";
import type { IconName } from "@/components";
import { Spot } from "@/components/art";
import { Settle } from "@/components/motion";
import { useData } from "@/data";
import { isVisitor, VisitorPortrait } from "@/screens/glade/art/characters";
import { ListenPage } from "@/screens/glade/listen-page";
import { useGlade } from "@/screens/glade/use-glade";
import { radius, space, useTheme } from "@/theme";
import { Later } from "./later";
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
  const data = useData();
  const brought = before ? rewardLine(rewardSummary(before, data)) : "";
  const { kind, route } = followOn(draft);
  const { help, reframes } = reflect.followOn;
  return (
    <>
      <T as="heading">{lineFor(reflect.closing.lines[closingFor(draft)], draft.id)}</T>
      {/* On a heavy evening this comes before anything else, and doesn't wait to be scrolled to. */}
      {kind === "help" && (
        <Also icon="life-buoy" label={help.title} onPress={() => router.push(route as Href)} />
      )}
      {brought ? (
        <View style={styles.clearing}>
          <Settle>
            <Spring />
          </Settle>
          <Later at={1100}>
            <T tone="inkSoft">{brought}</T>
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
        <Also
          icon="message-circle"
          label={reframes.title}
          onPress={() => router.push(route as Href)}
        />
      )}
    </>
  );
}

/** One more place to go, said quietly: tonight is about what they wrote. */
function Also({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Tap onPress={onPress} style={styles.also}>
      <Icon name={icon} color={color.brand} />
      <T as="button" tone="brand" style={styles.alsoText}>
        {label}
      </T>
    </Tap>
  );
}

/**
 * Who came, and what they have for tonight. The story itself waits until it's opened: a first line
 * here would be read twice, and on many evenings if it wasn't opened.
 */
function Guest({ visit }: { visit: Visit }) {
  const { textScale } = useTheme();
  const id = visit.visitorId;
  if (!isVisitor(id)) return null;
  const { name, character, title } = visitorWords(id);
  // A later part is known by its story. Somebody new, or here for the company, by who they are.
  const part =
    visit.line === undefined && visit.chapter > 0 && glade.stories.next(title, visit.chapter + 1);
  return (
    <View style={styles.guest}>
      <VisitorPortrait id={id} size={88} />
      <View style={[styles.speech, { flexBasis: 190 * textScale }]}>
        <T as="strong">{name}</T>
        <T tone="inkSoft">{part || character}</T>
      </View>
    </View>
  );
}

/** Listening opens their story right here. The end of it is the end of the evening too. */
export function Goodnight({ visit, onDone }: { visit: Visit | null; onDone: () => void }) {
  const { view, waiting } = useGlade();
  const [listening, setListening] = useState(false);
  if (!visit) return <Button label={reflect.closing.done} onPress={onDone} />;
  return (
    <>
      <Button label={glade.visitors.listen(visit.visitorId)} onPress={() => setListening(true)} />
      <Button label={reflect.closing.done} kind="quiet" onPress={onDone} />
      {listening && (
        <ListenPage open first={visit.id} here={view.here} waiting={waiting} onClose={onDone} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  also: { flexDirection: "row", alignItems: "center", gap: space.s, borderRadius: radius.field },
  alsoText: { flexShrink: 1 },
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
