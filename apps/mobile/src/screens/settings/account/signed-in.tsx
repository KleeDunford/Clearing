import { account as words } from "@clearing/content/settings";
import { addDays, formatDate, journalDateFor } from "@clearing/core";
import type { Ms } from "@clearing/core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Confirm, Icon, Notice, T } from "@/components";
import type { IconName } from "@/components";
import { useNow } from "@/data";
import {
  deleteAccount,
  deleteOnlineCopy,
  joinAccount,
  signOut,
  syncNow,
  useSync,
} from "@/services/sync";
import type { SyncStatus } from "@/services/sync";
import { space, useTheme } from "@/theme";
import { Section } from "../parts/section";
import { useSteady } from "../parts/use-steady";
import { Problem } from "./problem";

const { signedIn } = words;
type Asking = "signOut" | "removeCopy" | "remove";

/** Where the online copy stands, and every way to stop it. */
export function SignedIn({
  onGone,
}: {
  /** Something online was deleted, and they are signed out. Says what. */
  onGone: (done: string) => void;
}) {
  const sync = useSync();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [deleting, setDeleting] = useState<Asking | null>(null);
  const [notDeleted, setNotDeleted] = useState(false);
  const steady = useSteady(asking !== null);

  async function confirm() {
    const what = asking;
    setAsking(null);
    setNotDeleted(false);
    if (what === "signOut") return signOut();
    if (!what) return;
    setDeleting(what);
    const gone = await (what === "removeCopy" ? deleteOnlineCopy() : deleteAccount());
    setDeleting(null);
    if (gone) onGone(words[what].done);
    else setNotDeleted(true);
  }

  const ask = asking ? words[asking] : null;
  return (
    <>
      <T as="title">{words.title}</T>
      <T>{signedIn.as(sync.email ?? "")}</T>
      {notDeleted ? (
        <Notice kind="problem">{words.problems.notDeleted}</Notice>
      ) : (
        !deleting && <Standing sync={sync} />
      )}
      <Button
        kind="secondary"
        label={signedIn.now}
        busy={sync.state === "syncing" && !deleting}
        disabled={!!deleting}
        onPress={() => {
          setNotDeleted(false);
          void syncNow();
        }}
      />
      <Button
        kind="quiet"
        label={words.signOut.button}
        disabled={!!deleting}
        onPress={() => setAsking("signOut")}
      />
      <Section heading={words.delete.heading}>
        <Button
          kind="danger"
          label={words.removeCopy.button}
          busy={deleting === "removeCopy"}
          disabled={!!deleting}
          onPress={() => setAsking("removeCopy")}
        />
        <Button
          kind="danger"
          label={words.remove.button}
          busy={deleting === "remove"}
          disabled={!!deleting}
          onPress={() => setAsking("remove")}
        />
      </Section>
      <Confirm
        open={ask !== null}
        onClose={() => setAsking(null)}
        title={ask?.title ?? ""}
        body={ask?.body ?? ""}
        confirmLabel={ask?.confirm ?? ""}
        cancelLabel={ask?.cancel}
        danger={asking !== "signOut"}
        onConfirm={() => steady(() => void confirm())}
      />
    </>
  );
}

function Standing({ sync }: { sync: SyncStatus }) {
  const now = useNow();
  const { color } = useTheme();
  const { state, problem, notCopied, lastSyncedAt } = sync;
  // "It didn't work" is about something they pressed. A copy that stopped has words of its own.
  const other = problem && problem !== "offline" && problem !== "server" ? problem : null;
  const lines: Partial<Record<SyncStatus["state"], [IconName, string]>> = {
    syncing: ["refresh-cw", signedIn.working],
    offline: ["cloud-off", signedIn.waiting],
    problem: ["alert-circle", signedIn.failed],
    // With some left out, "everything" would not be true.
    ...(notCopied ? null : { upToDate: ["check-circle", signedIn.upToDate] }),
  };
  const line = lines[state];
  return (
    <>
      {other ? (
        <Problem problem={other} />
      ) : line ? (
        <View accessibilityLiveRegion="polite" style={styles.line}>
          <Icon name={line[0]} color={color.brand} />
          <T style={styles.words}>{line[1]}</T>
        </View>
      ) : null}
      {notCopied > 0 && <Notice>{signedIn.notCopied(notCopied)}</Notice>}
      {lastSyncedAt !== null && state !== "syncing" ? (
        <T as="small" tone="inkSoft">
          {lastCopied(lastSyncedAt, now)}
        </T>
      ) : null}
    </>
  );
}

function lastCopied(at: Ms, now: Ms): string {
  const [day, today] = [journalDateFor(at), journalDateFor(now)];
  const name =
    day === today
      ? signedIn.days.today
      : day === addDays(today, -1)
        ? signedIn.days.yesterday
        : formatDate(day, { month: "long", day: "numeric" });
  const time = new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return signedIn.last(name, time);
}

/** These entries went to a different account before. Asked before any of them is copied. */
export function OtherAccount() {
  const { email } = useSync();
  const { otherAccount } = words;
  return (
    <>
      <T as="title">{otherAccount.title}</T>
      <T>{otherAccount.body(email ?? "")}</T>
      <Button label={otherAccount.join} onPress={() => void joinAccount()} />
      <Button kind="secondary" label={otherAccount.leave} onPress={() => void signOut()} />
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", gap: space.m },
  words: { flex: 1 },
});
