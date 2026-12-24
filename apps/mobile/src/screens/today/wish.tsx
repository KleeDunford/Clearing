import { hopeOf, showsHope } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useData } from "@/data";
import { HopeNote } from "@/screens/reframes/hope-note";

/**
 * What they would like at home, in their own words, under the greeting of their first days. It can
 * be a sad sentence, so one press on it changes it or takes it away.
 */
export function Wish({ today }: { today: DateKey }) {
  const data = useData();
  const there = !!hopeOf(data);
  // Taken away, there is a way to put it back until they leave.
  const [was, setWas] = useState(there);
  if (there && !was) setWas(true);
  useFocusEffect(useCallback(() => () => setWas(false), []));
  return (there || was) && showsHope(data, today) ? <HopeNote small /> : null;
}
