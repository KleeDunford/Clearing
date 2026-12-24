import { kitWords } from "@clearing/content/kit";
import { patchMain, settingsOf } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { Button, Notice, T } from "@/components";
import { commit, store, useData, useStoreState } from "@/data";
import { now } from "@/services/clock";
import { space } from "@/theme";

const words = kitWords.unreadable;

/**
 * Said plainly when some of what they saved couldn't be read as the app opened. On Today it can be
 * put away, because they may have no backup and nothing more to do about it.
 */
export function Unreadable({ welcome = false }: { welcome?: boolean }) {
  const router = useRouter();
  const { unreadable } = useStoreState();
  const { unreadableSeen = 0 } = settingsOf(useData());
  if (welcome ? !unreadable : unreadable <= unreadableSeen) return null;
  const hide = () =>
    void commit([patchMain(store.getData(), "settings", { unreadableSeen: unreadable }, now())]);
  return (
    <Notice title={words.title}>
      <T>{welcome ? words.welcome : words.body}</T>
      <Button
        kind="secondary"
        style={styles.button}
        label={words.button}
        onPress={() => router.push(`/settings/backup${welcome ? "?from=welcome" : ""}`)}
      />
      {!welcome && <Button kind="quiet" label={words.hide} onPress={hide} />}
    </Notice>
  );
}

const styles = StyleSheet.create({ button: { marginTop: space.s } });
