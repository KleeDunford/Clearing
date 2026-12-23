import { useState } from "react";
import { setReminder } from "@/services/reminders";
import type { Onramp } from "./use-onramp";

/** The evening reminder at the end of the welcome. The phone is asked only after they say yes. */
export function useReminderOffer({ next }: Onramp) {
  const [time, setTime] = useState("20:00");
  const [asking, setAsking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  return {
    time,
    setTime,
    asking,
    blocked,
    async yes() {
      setAsking(true);
      const { status } = await setReminder("reminder", { on: true, time });
      setAsking(false);
      if (status === "on") next({ reminder: time });
      else setBlocked(true);
    },
  };
}
export type ReminderOffer = ReturnType<typeof useReminderOffer>;
