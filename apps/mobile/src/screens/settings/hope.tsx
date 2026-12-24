import { settings } from "@clearing/content/settings";
import { changeHope, hopeOf, profileOf } from "@clearing/core";
import { Redirect } from "expo-router";
import { useState } from "react";
import { Button, Field, LeftHere, Screen, T, useSay } from "@/components";
import { useChanged } from "@/components/steady";
import { commit, store, useData, useDraft } from "@/data";
import { now } from "@/services/clock";
import { useLeave } from "../rooms/leave";

const words = settings.hope;

/**
 * What they'd like to be able to do at home (`/settings/hope`): in other words, or taken away. The
 * app shows it where things are decided, so a sentence that has come to hurt has to be able to go.
 */
export function HopeScreen() {
  const leave = useLeave("/settings");
  const data = useData();
  const hope = hopeOf(data);
  const [text, setText, draft] = useDraft("hope", hope);
  /** What they took away here, to put back. */
  const [taken, setTaken] = useState<string | null>(null);
  const gone = taken !== null && !hope && !text.trim();
  useSay(gone ? words.removed : null);
  useChanged(gone);
  // Someone here for another person was never asked.
  if (profileOf(data).audience === "supporter") return <Redirect href="/settings" />;

  const save = () => {
    void draft.save(changeHope(store.getData(), text, now()));
    leave();
  };
  const remove = () => {
    draft.drop();
    void commit(changeHope(store.getData(), "", now()));
    setTaken(hope);
  };
  const putBack = () => {
    void commit(changeHope(store.getData(), taken ?? "", now()));
    setTaken(null);
  };

  return (
    <Screen
      title={words.title}
      back
      backTo="/settings"
      footer={
        <Button
          label={words.save}
          needs={(!draft.changed || !text.trim()) && words.needs}
          onPress={save}
        />
      }
    >
      <LeftHere draft={draft} />
      <Field
        label={words.title}
        asked
        multiline
        value={text}
        onChangeText={setText}
        placeholder={words.placeholder}
        maxLength={400}
      />
      {gone ? <T>{words.removed}</T> : null}
      {gone ? (
        <Button kind="quiet" label={words.undo} onPress={putBack} />
      ) : hope ? (
        <Button kind="quiet" label={words.remove} onPress={remove} />
      ) : null}
    </Screen>
  );
}
