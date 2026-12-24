import { reflect } from "@clearing/content/reflect";
import { canReflectOn, journalDateFor } from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Button, Empty, Screen } from "@/components";
import { store, useData, useNow } from "@/data";
import { now } from "@/services/clock";
import { ChangeWords } from "./change-words";
import { DayPage } from "./day-page";
import { WriteLookBack } from "./look-back";

/** `/reflect/2027-01-05`, or `/reflect/today`. */
export function ReflectScreen({ date }: { date: string }) {
  return <Day key={date} date={date} />;
}

/**
 * One day. A day with a look-back opens to read, whole, and can be changed from there: all of it
 * while the day is open, and their own words for good. A day without one opens to write. Any other
 * day says kindly that it has closed.
 */
function Day({ date: asked }: { date: string }) {
  const router = useRouter();
  const time = useNow();
  // "Today" stays the day it was when this opened, also when 4 am goes by.
  const [date] = useState<DateKey>(() => (asked === "today" ? journalDateFor(now()) : asked));
  const [view, setView] = useState<"read" | "write" | "words" | "closed">(() =>
    store.getData().reflections[date] ? "read" : canReflectOn(date, now()) ? "write" : "closed",
  );
  const [rereading] = useState(view === "read");
  /** Everything as it was before they changed this day a moment ago. */
  const [undo, setUndo] = useState<Data | null>(null);
  // Left unfinished, and saved as it closed: that can come a moment after this page.
  const savedNow = !!useData().reflections[date];
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  if (view === "read" || (view === "closed" && savedNow))
    return (
      <DayPage
        date={date}
        undo={undo}
        onChange={canReflectOn(date, time) ? () => setView("write") : undefined}
        onChangeWords={() => setView("words")}
      />
    );
  if (view === "words")
    return (
      <ChangeWords
        date={date}
        onLeave={() => {
          setUndo(null);
          setView("read");
        }}
      />
    );
  if (view === "write")
    return (
      <WriteLookBack
        date={date}
        again={rereading}
        onLeave={(before) => {
          if (!rereading) return leave();
          setUndo(before);
          setView("read");
        }}
        onDone={() => router.dismissTo("/")}
      />
    );
  const { title, body, button } = reflect.tooOld;
  return (
    <Screen back title={title}>
      <Empty art="notebook" body={body}>
        <Button label={button} onPress={() => router.replace("/reflect/today")} />
      </Empty>
    </Screen>
  );
}
