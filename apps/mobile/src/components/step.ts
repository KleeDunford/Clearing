/**
 * How <StepSwap> reaches the parts of a screen it needs, without them knowing about it.
 * Kept free of animation code, because every <T> imports it.
 */
import { createContext } from "react";
import type { Ref, RefObject } from "react";
import type { TextInstance } from "react-native";

export { focusOn } from "./focus";

/** Hands over the headings inside it, for a screen that moves to one of them by itself. */
export const StepTitle = createContext<((title: TextInstance | null) => void) | null>(null);

/** Inside a <Screen>, scrolls back to the top. */
export const ScrollToTop = createContext<(() => void) | null>(null);

/** For a part of the kit that needs the ref a screen may want as well. */
export const bothRefs =
  <I>(own: RefObject<I | null>, given: Ref<I> | undefined) =>
  (node: I | null) => {
    own.current = node;
    if (typeof given === "function") given(node);
    else if (given) given.current = node;
  };
