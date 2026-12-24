import { about } from "@clearing/content/settings";
import { profileOf } from "@clearing/core";
import Constants from "expo-constants";
import { Heading, Screen, Section, Sections, T } from "@/components";
import { Mark } from "@/components/art";
import { useData } from "@/data";

export function AboutScreen() {
  const helping = profileOf(useData()).audience === "supporter";
  const version = Constants.expoConfig?.version;
  return (
    <Screen back backTo="/settings">
      <Mark size={96} />
      <Heading title={about.title} />
      <Sections>
        {about.sections.map(({ heading, body, supporter }) => (
          <Section key={heading} title={heading}>
            {((helping && supporter) || body).map((line) => (
              <T key={line}>{line}</T>
            ))}
          </Section>
        ))}
      </Sections>
      {version ? (
        <T as="small" tone="inkQuiet">
          {about.version(version)}
        </T>
      ) : null}
    </Screen>
  );
}
