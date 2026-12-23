import { sortWords } from "@clearing/content/sort";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { Button, Notice, T } from "@/components";

/** When it is still very hard: a kind word, and the way to Help. */
export function HelpNotice({ children }: { children: string }) {
  const router = useRouter();
  return (
    <Notice kind="help">
      <T>{children}</T>
      <Button
        kind="quiet"
        label={sortWords.after.helpLink}
        onPress={() => router.push("/help")}
        style={styles.link}
      />
    </Notice>
  );
}

const styles = StyleSheet.create({ link: { alignSelf: "flex-start", paddingHorizontal: 0 } });
