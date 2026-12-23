import { about } from "@clearing/content/settings";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { Button, Heading, Screen, Section, Sections, T } from "@/components";
import { Mark } from "@/components/art";
import { space } from "@/theme";

export function AboutScreen() {
  const router = useRouter();
  const version = Constants.expoConfig?.version;
  return (
    <Screen back backTo="/settings">
      <Mark size={96} />
      <Heading title={about.title} />
      <Sections>
        {about.sections.map(({ heading, body }) => (
          <Section key={heading} title={heading}>
            {body.map((line) => (
              <T key={line}>{line}</T>
            ))}
          </Section>
        ))}
      </Sections>
      <Button
        kind="secondary"
        icon="life-buoy"
        label={about.helpButton}
        onPress={() => router.push("/help")}
        style={styles.help}
      />
      {version ? (
        <T as="small" tone="inkQuiet">
          {about.version(version)}
        </T>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ help: { marginTop: space.l } });
