import { useLayoutEffect, useRef } from "react";
import type { ViewInstance } from "react-native";
import { hearOnce } from "./focus";

/**
 * For a named group whose question is also printed over it: a browser would read it twice. Give
 * what comes back to the group as its ref. Under a title that says the same, the group is called
 * `instead`, or nothing. A smaller line over it is left to the eye, and the name says it.
 *
 *   const group = useHeardOnce();
 *   <View ref={group} role="group" accessibilityLabel={label}>
 *
 * The groups of the kit do this already, and so does useGroupKeys.
 */
export function useHeardOnce(instead: string | null = null) {
  const group = useRef<ViewInstance>(null);
  // Every time it is drawn, because the title can change.
  useLayoutEffect(() => hearOnce(group.current, instead));
  return group;
}
