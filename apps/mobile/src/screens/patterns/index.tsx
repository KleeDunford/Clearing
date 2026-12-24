import { checkInWords } from "@clearing/content/check-in";
import { patternWords as words } from "@clearing/content/patterns";
import {
  checkInDue,
  checkInsOf,
  checkInTrend,
  findings,
  isEvening,
  list,
  rememberPatterns,
} from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { useEffect, useMemo } from "react";
import { Button, Columns, Empty, Line, Lines, Screen, Sections } from "@/components";
import { commit, store, useData, useNow, useToday } from "@/data";
import { now } from "@/services/clock";
import { canSay, FindingRow, keyOf, OpenFinding } from "./finding";

/** What the person's own notes show them: one thing at a time, and the others by name. */
export function PatternsScreen() {
  const data = useData();
  const today = useToday();
  const evening = isEvening(data, useNow());
  const router = useRouter();
  const [first, ...others] = useMemo(
    () => findings(data, today).filter((f) => canSay(data, f)),
    [data, today],
  );

  // Whatever has been on this page stays on it, and changes with the facts.
  useEffect(() => {
    const changes = rememberPatterns(store.getData(), findings(data, today), now());
    if (changes.length) void commit(changes);
  }, [data, today]);

  const hasCheck = checkInDue(data, today) || checkInsOf(data).length > 0;

  if (!first) {
    const written = (["pauses", "sorts", "reflections"] as const).some(
      (name) => list(data, name).length > 0,
    );
    return (
      <Screen title={words.title} back backTo="/notebook">
        <Sections>
          <Empty art="seedling" body={written ? words.even : words.empty}>
            {!written && evening && (
              <Button
                label={words.lookBack}
                onPress={() =>
                  router.push({ pathname: "/reflect/[date]", params: { date: "today" } })
                }
              />
            )}
          </Empty>
          {hasCheck && (
            <Lines>
              <CheckInLine data={data} today={today} />
            </Lines>
          )}
        </Sections>
      </Screen>
    );
  }

  return (
    <Screen title={words.title} lede={words.lede} back backTo="/notebook" wide>
      <Columns>
        <OpenFinding key={keyOf(first)} finding={first} />
        {(others.length > 0 || hasCheck) && (
          <Lines>
            {others.map((f) => (
              <FindingRow key={keyOf(f)} finding={f} />
            ))}
            {hasCheck && <CheckInLine data={data} today={today} />}
          </Lines>
        )}
      </Columns>
    </Screen>
  );
}

/** The monthly check lives on its own page. It joins this one when the first is due. */
function CheckInLine({ data, today }: { data: Data; today: DateKey }) {
  const router = useRouter();
  const { due, trend } = checkInWords;
  const detail = checkInDue(data, today)
    ? due.detail
    : checkInTrend(data).ready
      ? trend.title
      : undefined;
  return (
    <Line
      spot="notebook"
      title={due.title}
      detail={detail}
      onPress={() => router.push("/check-in")}
    />
  );
}
