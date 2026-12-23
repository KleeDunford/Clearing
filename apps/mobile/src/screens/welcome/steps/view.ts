import type { ReactNode } from "react";
import type { Onramp } from "../use-onramp";

/** One screen of the welcome. The frame around it (bar, title, buttons) is the same for all. */
export interface StepView {
  title: string;
  help?: string;
  /** Over the title. */
  above?: ReactNode;
  body?: ReactNode;
  footer: ReactNode;
}
export type Step = (onramp: Onramp) => StepView;
