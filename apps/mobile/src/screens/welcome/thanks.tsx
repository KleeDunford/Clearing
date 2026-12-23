import { View } from "react-native";
import { Notice, useReveal } from "@/components";

/** A word of thanks under an answer that took something to give. */
export function Thanks({ children }: { children: string | false | null }) {
  // Under the buttons of a small phone, nobody would know it was said.
  const wrap = useReveal(!!children);
  return (
    <View ref={wrap} accessibilityLiveRegion="polite">
      {children ? (
        <Notice kind="good" icon="heart">
          {children}
        </Notice>
      ) : null}
    </View>
  );
}
