import { answerLabels, pauseWords, toOptions } from "@clearing/content/pause";
import { hopeWords } from "@clearing/content/reframes";
import { roomsToPick } from "@clearing/core";
import type { PauseAnswer, PauseAsk, PauseQuestionId } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList, Field, Groups, T, Taped, useReveal, Written } from "@/components";
import { Enter } from "@/components/motion";
import { useData } from "@/data";
import { space } from "@/theme";
import type { StepProps } from "../flow";
import { ReplacesLost } from "../start";

const words = pauseWords.questions;
const NONE = "none";

/** One of the few more questions. It is the title of its page, and it can stay open. */
export function QuestionStep({ ask, draft, set }: StepProps & { ask: PauseAsk }) {
  const answer = (q: PauseQuestionId, said: PauseAnswer) =>
    set({ answers: { ...draft.answers, [q]: said } });
  if (ask === "whichRoom") return <WhichRoom draft={draft} set={set} />;
  if (ask === "whereLive") return <WhereLive draft={draft} set={set} answer={answer} />;
  return (
    <>
      {ask === "helpsGoal" ? <WhatFor roomId={draft.roomId} /> : null}
      <ChoiceList
        label={words.ask[ask]}
        options={toOptions(answerLabels)}
        value={draft.answers[ask] ?? null}
        onChange={(said) => answer(ask, said)}
      />
    </>
  );
}

/** The room it would go in, for the page after this one. */
function WhichRoom({ draft, set }: StepProps) {
  const [none, setNone] = useState(false);
  const rooms = roomsToPick(useData());
  return (
    <ChoiceList
      label={words.ask.whichRoom}
      options={[
        ...rooms.map((room) => ({ value: room.id, label: room.name })),
        { value: NONE, label: words.noRoom },
      ]}
      value={draft.roomId ?? (none ? NONE : null)}
      onChange={(id) => {
        setNone(id === NONE);
        if (id !== draft.roomId) {
          // What they said about another room was about that one.
          const { helpsGoal: _other, ...answers } = draft.answers;
          set({ roomId: id === NONE ? null : id, answers });
        }
      }}
    />
  );
}

/** What they want that room for, in their own words, over the question if it helps. */
function WhatFor({ roomId }: { roomId: string | null }) {
  const room = useData().rooms[roomId ?? ""];
  if (!room) return null;
  return (
    <Taped tape={false} tilt={-0.6} style={styles.paper}>
      <T as="small" tone="inkSoft">
        {hopeWords.room(room.name)}
      </T>
      <Written>{`“${room.purpose}”`}</Written>
    </Taped>
  );
}

/** Which spot, and whether it stands in for something lost, are asked only once there is one. */
function WhereLive({
  draft,
  set,
  answer,
}: StepProps & { answer: (q: PauseQuestionId, said: PauseAnswer) => void }) {
  const { choices, spotLabel, spotPlaceholder } = pauseWords.spot;
  // Kept here too, so changing the answer and changing it back loses nothing.
  const [spot, setSpot] = useState(draft.homeSpot);
  const hasSpot = draft.answers.whereLive === "yes";
  const which = useReveal(hasSpot);
  const spotIs = (homeSpot: string) => set({ homeSpot });
  return (
    <>
      <ChoiceList
        label={words.ask.whereLive}
        options={toOptions(choices)}
        value={draft.answers.whereLive ?? null}
        onChange={(said) =>
          set({
            answers: { ...draft.answers, whereLive: said },
            homeSpot: said === "yes" ? spot : "",
          })
        }
      />
      <View ref={which}>
        {hasSpot ? (
          <Enter style={styles.spot}>
            <Groups>
              <Field
                label={spotLabel}
                placeholder={spotPlaceholder}
                value={spot}
                onChangeText={(text) => {
                  setSpot(text);
                  spotIs(text);
                }}
                maxLength={120}
                returnKeyType="done"
              />
              <View style={styles.lost}>
                <ReplacesLost
                  value={draft.answers.replacesLost}
                  onChange={(said) => answer("replacesLost", said)}
                />
              </View>
            </Groups>
          </Enter>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  paper: { padding: space.l, gap: space.xs },
  spot: { paddingTop: space.m },
  lost: { gap: space.m },
});
