import { answerText, glade, thankYouNote } from "@clearing/content/glade";
import { passOnThing } from "@clearing/core";
import type { ThingId, Visit, VisitorId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, T } from "@/components";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { Prose } from "./prose";
import type { Steady } from "./use-steady";

/** Who it goes to. Every button is the same: nobody here is the right answer. */
export function PassOnTo({
  thingId,
  here,
  steady,
  onGiven,
}: {
  thingId: ThingId;
  here: readonly Visit[];
  /** The page's own, so that the tap that brought this here can't also give the thing away. */
  steady: Steady;
  onGiven: (visitorId: VisitorId) => void;
}) {
  const give = (visitorId: VisitorId) => {
    const note = thankYouNote(visitorId, thingId);
    void commit(passOnThing(store.getData(), thingId, visitorId, now(), note));
    onGiven(visitorId);
  };
  return (
    <>
      <T tone="inkSoft">{glade.passOn.line}</T>
      <View style={styles.list}>
        {here.map(({ visitorId }) => (
          <Button
            key={visitorId}
            kind="secondary"
            label={glade.passOn.to(visitorId)}
            onPress={() => steady(() => give(visitorId))}
          />
        ))}
      </View>
    </>
  );
}

/** What they say when it is theirs. */
export function Given({ visitorId, thingId }: { visitorId: VisitorId; thingId: ThingId }) {
  return (
    <>
      <Prose>{answerText(visitorId, "asks", "passOn")}</Prose>
      <T tone="inkSoft">{glade.offers.passedOn(thingId)}</T>
    </>
  );
}

const styles = StyleSheet.create({ list: { gap: space.m } });
