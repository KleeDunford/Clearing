import { profileOf } from "@clearing/core";
import { useLocalSearchParams } from "expo-router";
import { useData, useNow } from "@/data";
import { Composer } from "./composer";
import { draftOf, startingWords } from "./messages";
import { MomentPage } from "./moment";
import { Phrasebook } from "./phrasebook";
import { Updates } from "./updates";
import { useTheirWords } from "./words";

/**
 * /share: updates to send for the person themselves, or what to say for someone who supports them.
 * /share?say=sorted opens the message box with those words; /share?moment=seeing opens one moment.
 */
export function ShareScreen() {
  const { say, moment } = useLocalSearchParams<{ say?: string; moment?: string }>();
  const data = useData();
  const start = startingWords(say, data, useNow());
  const found = useTheirWords().moments.find(({ id }) => id === moment);
  if (say && start !== null) return <Composer key={say} say={draftOf(say, data)} start={start} />;
  if (found) return <MomentPage moment={found} />;
  return profileOf(data).audience === "supporter" ? <Phrasebook /> : <Updates />;
}
