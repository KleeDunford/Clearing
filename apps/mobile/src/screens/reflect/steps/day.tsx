import { reflect } from "@clearing/content/reflect";
import { HelpLink } from "@/components";
import { DayRating } from "../day-rating";
import type { LookBack } from "../use-look-back";
import { useWhen } from "../when";

export function DayStep({ draft, rate }: LookBack) {
  const label = reflect.day.title(useWhen(draft.id));
  return (
    <>
      <DayRating label={label} value={draft.dayRating} onChange={rate} />
      <HelpLink />
    </>
  );
}
