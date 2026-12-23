import { settings as words } from "@clearing/content/settings";
import { patchMain, profileOf } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Confirm, T } from "@/components";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { Section } from "./parts/section";

const { who } = words;

/** Undoes a wrong choice in the first run. It changes every tab, so it asks first. */
export function Who() {
  const router = useRouter();
  const profile = profileOf(useData());
  const [asking, setAsking] = useState(false);
  const other = profile.audience === "me" ? "supporter" : "me";
  // Someone who came for another person has never made a plan of their own.
  const first = other === "me" && !profile.roadmap.length;

  function change() {
    setAsking(false);
    void commit([patchMain(store.getData(), "profile", { audience: other }, now())]);
    router.dismissTo("/");
    if (first) router.push("/welcome");
  }

  return (
    <Section heading={who.heading}>
      <T>{who.now[profile.audience]}</T>
      <Button
        kind="secondary"
        label={who.change[profile.audience]}
        onPress={() => setAsking(true)}
      />
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={who.ask[other].title}
        body={first ? who.ask.me.first : who.ask[other].body}
        confirmLabel={who.confirm}
        onConfirm={change}
      />
    </Section>
  );
}
