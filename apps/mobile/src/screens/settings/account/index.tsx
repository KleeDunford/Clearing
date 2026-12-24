import { account as words, backup } from "@clearing/content/settings";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Screen, T } from "@/components";
import { StepSwap } from "@/components/motion";
import { cancelCode, isSyncConfigured, useSync } from "@/services/sync";
import type { SyncStatus } from "@/services/sync";
import { CodeStep, EmailStep } from "./sign-in";
import { OtherAccount, SignedIn } from "./signed-in";

type View = "email" | "code" | "other" | "signedIn";
const viewOf = ({ state, problem }: SyncStatus): View =>
  state === "signedOut"
    ? "email"
    : state === "codeSent"
      ? "code"
      : problem === "otherAccount"
        ? "other"
        : "signedIn";

/** Optional, and the last thing anyone needs: it copies entries online and does nothing else. */
export function AccountScreen() {
  const view = viewOf(useSync());
  const [note, setNote] = useState<string | null>(null);
  if (!isSyncConfigured) return <Unavailable />;
  // What was deleted has been said. Signing in again starts afresh.
  if (note && view !== "email") setNote(null);
  return (
    <Screen back={view === "code" ? cancelCode : true} backTo="/settings">
      <StepSwap stepKey={view} direction={view === "email" ? "back" : "forward"}>
        {view === "email" && <EmailStep note={note} />}
        {view === "code" && <CodeStep />}
        {view === "other" && <OtherAccount />}
        {view === "signedIn" && <SignedIn onGone={setNote} />}
      </StepSwap>
    </Screen>
  );
}

/** Nothing links here in a version without an online copy, but an old link may. */
function Unavailable() {
  const router = useRouter();
  return (
    <Screen title={words.title} back backTo="/settings">
      <T>{words.unavailable}</T>
      <Button label={backup.save.button} onPress={() => router.replace("/settings/backup")} />
    </Screen>
  );
}
