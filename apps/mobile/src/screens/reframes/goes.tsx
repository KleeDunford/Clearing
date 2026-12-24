import { kitWords } from "@clearing/content/kit";
import { toOptions } from "@clearing/content/pause";
import { reframeWords } from "@clearing/content/reframes";
import { sortWords } from "@clearing/content/sort";
import { planDates } from "@clearing/core";
import type { DateKey, LeavingPlan } from "@clearing/core";
import { View } from "react-native";
import { Button, ChoiceList, Field, Groups, Screen, useReveal } from "@/components";
import { Enter } from "@/components/motion";
import { WayOutFields } from "@/screens/sort/way-out";
import { space } from "@/theme";

const words = reframeWords.goes;
type Choice = keyof typeof words.choices;

export interface WhereItGoes {
  choice: Choice | null;
  /** What it is, for one that leaves: nobody can ask about a thing without a name. */
  item: string;
  plan: Pick<LeavingPlan, "way" | "when">;
}
export const nothingYet = (today: DateKey): WhereItGoes => ({
  choice: null,
  item: "",
  plan: { way: null, when: planDates(today).tomorrow },
});

/**
 * What happens to the thing: it stays, it leaves on a day, it goes in a Maybe box, or not now. For a
 * thing that isn't theirs, it stays for now or goes back to whoever it belongs to.
 */
export function Goes({
  value,
  onChange,
  notMine,
  onBack,
  onNext,
}: {
  value: WhereItGoes;
  onChange: (value: WhereItGoes) => void;
  notMine: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const { choice, item, plan } = value;
  const leaves = choice === "letGo";
  const how = useReveal(leaves);
  const choices = notMine ? toOptions(words.notMine.choices) : toOptions(words.choices);
  const pick = (picked: Choice) =>
    onChange({
      ...value,
      choice: picked,
      // Somebody else's thing goes back to them.
      plan: notMine && !plan.way ? { ...plan, way: "giveTo" } : plan,
    });
  return (
    <Screen
      title={words.title}
      lede={notMine ? words.notMine.help : undefined}
      back={onBack}
      sheet
      footer={
        <Button
          label={kitWords.next}
          needs={!choice ? words.missing : leaves && !plan.way && sortWords.plan.missing}
          onPress={onNext}
        />
      }
    >
      <ChoiceList<Choice> label={words.title} options={choices} value={choice} onChange={pick} />
      <View ref={how}>
        {leaves ? (
          <Enter style={{ paddingTop: space.m }}>
            <Groups>
              <Field
                label={words.itemLabel}
                placeholder={words.itemPlaceholder}
                value={item}
                onChangeText={(text) => onChange({ ...value, item: text })}
                maxLength={80}
                returnKeyType="done"
              />
              <WayOutFields
                plan={{ ...plan }}
                onChange={(next) => onChange({ ...value, plan: next })}
              />
            </Groups>
          </Enter>
        ) : null}
      </View>
    </Screen>
  );
}
