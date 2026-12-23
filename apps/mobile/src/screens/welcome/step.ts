import type { FlowProps } from "@/components";
import type { Onramp } from "./use-onramp";

/** What one step puts on the page. The rest is the same for all of them. */
export type StepView = Pick<
  FlowProps,
  "above" | "over" | "title" | "help" | "children" | "next" | "footer" | "skip"
>;
export type Step = (run: Onramp) => StepView;
