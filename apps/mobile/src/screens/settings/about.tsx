import { about } from "@clearing/content/settings";
import { profileOf } from "@clearing/core";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Screen, T } from "@/components";
import { Mark } from "@/components/art";
import { useData } from "@/data";
import { space } from "@/theme";
import { Section } from "./parts/section";

export function AboutScreen() {
  const router = useRouter();
  const helping = profileOf(useData()).audience === "supporter";
  const version = Constants.expoConfig?.version;
  return (
    <Screen back backTo="/settings">
      <View style={styles.mark}>
        <Mark size={104} />
      </View>
      <T as="title" center>
        {about.title}
      </T>
      {about.sections.map(({ heading, body, supporter }) => (
        <Section key={heading} heading={heading}>
          {((helping && supporter) || body).map((line) => (
            <T key={line}>{line}</T>
          ))}
        </Section>
      ))}
      <Button
        kind="secondary"
        icon="life-buoy"
        label={about.helpButton}
        onPress={() => router.push("/help")}
        style={styles.help}
      />
      {version ? (
        <T as="small" tone="inkQuiet" center>
          {about.version(version)}
        </T>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ mark: { alignItems: "center" }, help: { marginTop: space.l } });
