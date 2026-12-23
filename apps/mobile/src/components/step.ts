/**
 * How <StepSwap> reaches the parts of a screen it needs, without them knowing about it.
 * Kept free of animation code, because every <T> imports it.
 */
import { createContext } from "react";
import type { TextInstance } from "react-native";

/** Inside a step, the first title hands itself over, so a screen reader can be moved to it. */
export const StepTitle = createContext<((title: TextInstance | null) => void) | null>(null);

/** Inside a <Screen>, scrolls back to the top. */
export const ScrollToTop = createContext<(() => void) | null>(null);
