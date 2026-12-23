import { reflect } from "@clearing/content/reflect";
import { makeId } from "@clearing/core";
import type { CameIn } from "@clearing/core";
import { randomUUID } from "expo-crypto";
import { StyleSheet, View } from "react-native";
import { Icon, T, Tap } from "@/components";
import { now } from "@/services/clock";
import { radius, size, space, useTheme } from "@/theme";
import { Things } from "../things";
import type { LookBack } from "../use-look-back";

const words = reflect.cameIn;

export function CameInStep({ draft, edit }: LookBack) {
  return (
    <>
      <Things
        things={draft.cameIn}
        onChange={(cameIn) => edit({ cameIn })}
        words={words}
        ways={words.routes}
        wayOf={(thing) => thing.route}
        withWay={(thing, route) => ({ ...thing, route })}
        make={(route): CameIn => ({
          id: makeId(now(), randomUUID()),
          what: "",
          route,
          pauseId: null,
        })}
        source={(thing) => (thing.pauseId ? words.fromPause : null)}
      />
      <Tempted times={draft.urgesRidden} onChange={(urgesRidden) => edit({ urgesRidden })} />
    </>
  );
}

/** Things that tempted them and stayed where they were. */
function Tempted({ times, onChange }: { times: number; onChange: (times: number) => void }) {
  const { color } = useTheme();
  const step = (icon: "minus" | "plus", label: string, by: number) => (
    <Tap
      onPress={() => onChange(times + by)}
      disabled={times + by < 0 || times + by > 99}
      accessibilityLabel={label}
      style={[styles.step, { backgroundColor: color.card, borderColor: color.lineStrong }]}
    >
      <Icon name={icon} />
    </Tap>
  );
  return (
    <View style={styles.tempted} role="group" accessibilityLabel={words.left.label}>
      <T as="label">{words.left.label}</T>
      <View style={styles.steps}>
        {step("minus", words.left.fewer, -1)}
        <T style={styles.said} accessibilityLiveRegion="polite">
          {words.left.said(times)}
        </T>
        {step("plus", words.left.more, 1)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tempted: { gap: space.m, marginTop: space.s },
  steps: { flexDirection: "row", alignItems: "center", gap: space.m },
  step: {
    width: size.target,
    height: size.target,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  /** Keeps the plus where it is as the words change, and gives way on a narrow screen. */
  said: { flexBasis: 160, flexShrink: 1 },
});
