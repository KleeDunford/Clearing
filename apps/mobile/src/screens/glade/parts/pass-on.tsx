import { answerText, glade, thankYouNote } from "@clearing/content/glade";
import { passOnThing } from "@clearing/core";
import type { ThingId, Visit, VisitorId } from "@clearing/core";
import { StyleSheet, View } from "react-native";
import { Button, T } from "@/components";
import { Settle } from "@/components/motion";
import { commit, store } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";
import { isVisitor, VisitorPortrait } from "../art/characters";
import { Prose } from "./prose";

/** Who it goes to. Every button is the same: nobody here is the right answer. */
export function PassOnTo({
  thingId,
  here,
  onGiven,
}: {
  thingId: ThingId;
  here: readonly Visit[];
  onGiven: (visitorId: VisitorId) => void;
}) {
  const give = (visitorId: VisitorId) => {
    const note = thankYouNote(visitorId, thingId);
    void commit(passOnThing(store.getData(), thingId, visitorId, now(), note));
    onGiven(visitorId);
  };
  if (!here.length) return <T tone="inkSoft">{glade.passOn.nobody}</T>;
  return (
    <>
      <T tone="inkSoft">{glade.passOn.line}</T>
      <View style={styles.list}>
        {here.map(({ visitorId }) => (
          <Button
            key={visitorId}
            kind="secondary"
            label={glade.passOn.to(visitorId)}
            onPress={() => give(visitorId)}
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
      {isVisitor(visitorId) && (
        <Settle>
          <VisitorPortrait id={visitorId} size={132} />
        </Settle>
      )}
      <Prose>{answerText(visitorId, "asks", "passOn")}</Prose>
      <T tone="inkSoft">{glade.offers.passedOn(thingId)}</T>
    </>
  );
}

const styles = StyleSheet.create({ list: { gap: space.m } });
