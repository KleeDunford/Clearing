import type { Belief, Id } from "@clearing/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { StepSwap } from "@/components/motion";
import { AllThoughts } from "./all";
import { Deck } from "./deck";
import { useHardwareBack } from "./hardware-back";
import { Start } from "./start";
import { TwoSided } from "./two-sided";

type Page =
  | { name: "start" }
  /** One thought at a time, for one reason. `first` is the card they picked from the whole list. */
  | { name: "deck"; belief: Belief; first?: Id }
  | { name: "sides" }
  | { name: "all" };

/** Where this moment came from, so that going back returns there even after a reload. */
const CAME_FROM: Record<string, Href> = { pause: "/pause", sort: "/sort" };

/** /reframes. Stuck on one thing: what makes it hard, then other ways to look at it. */
export function ReframesScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [trail, setTrail] = useState<Page[]>([{ name: "start" }]);
  const [backward, setBackward] = useState(false);
  const view = trail.at(-1)!;

  const open = (next: Page) => {
    setBackward(false);
    setTrail([...trail, next]);
  };
  const leave = () =>
    router.canGoBack() ? router.back() : router.replace(CAME_FROM[from ?? ""] ?? "/");
  const goBack = () => {
    if (trail.length === 1) return leave();
    setBackward(true);
    setTrail(trail.slice(0, -1));
  };
  useHardwareBack(view.name === "deck" ? null : goBack);

  return (
    <View style={styles.fill}>
      <StepSwap
        stepKey={trail.length + view.name}
        direction={backward ? "back" : "forward"}
        style={styles.fill}
      >
        {view.name === "start" ? (
          <Start
            onBack={goBack}
            onPick={(belief) => open({ name: "deck", belief })}
            onSides={() => open({ name: "sides" })}
            onAll={() => open({ name: "all" })}
          />
        ) : view.name === "deck" ? (
          <Deck
            belief={view.belief}
            first={view.first}
            moment={from === "pause" ? "pause" : "sort"}
            onBack={goBack}
            onDone={leave}
            onSides={() => open({ name: "sides" })}
          />
        ) : view.name === "sides" ? (
          <TwoSided onBack={goBack} />
        ) : (
          <AllThoughts
            onBack={goBack}
            onPick={(card) =>
              open({ name: "deck", belief: card.beliefs[0] ?? "control", first: card.id })
            }
          />
        )}
      </StepSwap>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
