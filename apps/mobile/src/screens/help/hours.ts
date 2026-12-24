import { helpScreen } from "@clearing/content/help";
import type { HelpResource } from "@clearing/content/help";
import type { Ms } from "@clearing/core";

/** "Monday at 10 am, your time". By the clock of whoever reads it, and always with the weekday. */
export function whenItOpens(opens: Ms, hours: HelpResource["hours"]): string {
  const at = new Date(opens);
  const day = at.toLocaleDateString("en-US", { weekday: "long" });
  const minutes = at.getMinutes() ? `:${String(at.getMinutes()).padStart(2, "0")}` : "";
  const hour = `${at.getHours() % 12 || 12}${minutes} ${at.getHours() < 12 ? "am" : "pm"}`;
  return helpScreen.opens(day, hour, at.getHours() !== hours?.from);
}
