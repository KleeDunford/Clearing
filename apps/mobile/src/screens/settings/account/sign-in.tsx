import { account as words } from "@clearing/content/settings";
import { useState } from "react";
import { Button, Field, Notice, T } from "@/components";
import { cancelCode, sendCode, useSync, verifyCode } from "@/services/sync";
import { Section } from "../parts/section";
import { Problem, PROBLEM } from "./problem";

/** An email address, and nothing to remember. */
export function EmailStep({ note }: { note: string | null }) {
  const { problem, email } = useSync();
  const [typed, setTyped] = useState<string | null>(null);
  // After being signed out from somewhere else, the address is still here to use again.
  const address = typed ?? email ?? "";
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    await sendCode(address);
    setBusy(false);
  }
  return (
    <>
      <T as="title">{words.title}</T>
      {note ? <Notice kind="good">{note}</Notice> : null}
      {problem && problem !== "badEmail" ? <Problem problem={problem} /> : null}
      <T tone="inkSoft">{words.lede}</T>
      <Field
        label={words.email.label}
        help={words.email.help}
        value={address}
        onChangeText={setTyped}
        error={problem === "badEmail" ? PROBLEM.badEmail : undefined}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={() => void send()}
      />
      <Button label={words.email.send} busy={busy} onPress={() => void send()} />
      <Section heading={words.copied.heading}>
        <T>{words.copied.body}</T>
        <T>{words.copied.never}</T>
      </Section>
    </>
  );
}

/** The code from the email. Leaving to read it and coming back finds this step again. */
export function CodeStep() {
  const { problem, email } = useSync();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"code" | "again" | null>(null);
  const [sentAgain, setSentAgain] = useState(false);
  async function confirm() {
    setSentAgain(false);
    setBusy("code");
    await verifyCode(code);
    setBusy(null);
  }
  async function again() {
    setBusy("again");
    setSentAgain(await sendCode(email ?? ""));
    setCode("");
    setBusy(null);
  }
  return (
    <>
      <T as="title">{words.code.title}</T>
      <T tone="inkSoft">{words.code.body(email ?? "")}</T>
      {sentAgain ? <Notice kind="good">{words.code.sentAgain}</Notice> : null}
      {problem && problem !== "badCode" ? <Problem problem={problem} /> : null}
      <Field
        label={words.code.label}
        value={code}
        onChangeText={setCode}
        error={problem === "badCode" ? PROBLEM.badCode : undefined}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        returnKeyType="done"
        onSubmitEditing={() => void confirm()}
      />
      <Button
        label={words.code.confirm}
        busy={busy === "code"}
        disabled={!/\d/.test(code)}
        onPress={() => void confirm()}
      />
      <Button
        kind="secondary"
        label={words.code.again}
        busy={busy === "again"}
        onPress={() => void again()}
      />
      <Button kind="quiet" label={words.code.change} onPress={cancelCode} />
    </>
  );
}
