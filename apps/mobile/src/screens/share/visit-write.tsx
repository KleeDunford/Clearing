import { choicesFor, OFFERS, PUT_DOWN } from "@clearing/content/supporter";
import type { Choice } from "@clearing/content/supporter";
import { addDays, formatDate, weekdayOf } from "@clearing/core";
import type { DateKey } from "@clearing/core";
import {
  hasVisitPage,
  OWN,
  saveVisitPage,
  startVisitPage,
  VISIT_PARTS,
  visitPage,
} from "@clearing/core/share";
import type { VisitPage } from "@clearing/core/share";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, Platform, View } from "react-native";
import {
  Button,
  ChoiceList,
  Chips,
  DayPicker,
  Field,
  Group,
  Groups,
  More,
  Screen,
  T,
  useReveal,
} from "@/components";
import { commit, store, useToday } from "@/data";
import { now } from "@/services/clock";
import { useTheirWords } from "./words";

/** Long enough to be a pause in the typing. */
const PAUSE = 600;

/**
 * The questions about the next visit, or this week. Everything can be left empty. `anew`: it is a new
 * page, which begins with what is on the one before. Nothing starts until they change something or
 * press Save, so whoever goes back has the page they had.
 */
export function WriteVisit({
  start,
  anew,
  onBack,
  onDone,
}: {
  start: VisitPage;
  anew?: { happened: boolean };
  /** Left out when this is where they came in. */
  onBack?: () => void;
  onDone: () => void;
}) {
  const today = useToday();
  const { visit: words, together } = useTheirWords();
  const { ask, notes, part: parts } = words;
  const [page, setPage] = useState(start);
  const latest = useRef(page);
  /** What the new page began with, until it is kept. */
  const begins = useRef(anew && { ...anew, with: start });
  const change = (patch: Partial<VisitPage>) => {
    latest.current = { ...latest.current, ...patch };
    setPage(latest.current);
  };
  const save = useMemo(
    () =>
      (pressed = false) => {
        const data = store.getData();
        const next = latest.current;
        const fresh = begins.current;
        const saved = fresh ? fresh.with : visitPage(data);
        const changed = (Object.keys(saved) as (keyof VisitPage)[]).some(
          (key) => saved[key] !== next[key].trim(),
        );
        if (!changed && !(fresh && pressed)) return;
        begins.current = undefined;
        void commit(
          fresh ? startVisitPage(data, next, now(), fresh) : saveVisitPage(data, next, now()),
        );
      },
    [],
  );
  const finish = () => {
    save(true);
    onDone();
  };
  const leave = () => {
    save();
    onBack?.();
  };
  // It is kept as they stop typing, and by whichever door they leave.
  useEffect(() => {
    const pause = setTimeout(save, PAUSE);
    return () => clearTimeout(pause);
  }, [page, save]);
  useEffect(() => {
    const away = AppState.addEventListener("change", (state) => state !== "active" && save());
    return () => {
      away.remove();
      save();
    };
  }, [save]);

  return (
    <Screen
      title={words.title}
      lede={anew && hasVisitPage(start) ? ask.again : ask.lede}
      // Opened from their page, so that's where back goes.
      back={onBack ? leave : true}
      footer={<Button label={ask.done} onPress={finish} />}
    >
      <Groups>
        {together ? null : (
          <WhichDay value={page.when} today={today} onChange={(when) => change({ when })} />
        )}
        {page.when ? (
          <Group label={ask.part}>
            <Chips
              single
              label={ask.part}
              options={VISIT_PARTS.map((value) => ({ value, label: parts[value] }))}
              value={page.part ? [page.part] : []}
              onChange={([part]) => change({ part: part ?? "" })}
            />
          </Group>
        ) : null}
        <Field
          multiline
          {...ask.together}
          value={page.together}
          onChangeText={(text) => change({ together: text })}
        />
        <Pick
          label={ask.offer}
          options={choicesFor(OFFERS, together)}
          value={page.offer}
          onChange={(offer) => change({ offer })}
        />
        {page.offer === OWN ? (
          <Field
            {...ask.offerOwn}
            value={page.offerOwn}
            onChangeText={(offerOwn) => change({ offerOwn })}
          />
        ) : null}
        <Pick
          label={ask.putDown}
          options={choicesFor(PUT_DOWN, together)}
          value={page.putDown}
          onChange={(putDown) => change({ putDown })}
        />
        {page.putDown === OWN ? (
          <Field
            {...ask.putDownOwn}
            value={page.putDownOwn}
            onChangeText={(putDownOwn) => change({ putDownOwn })}
          />
        ) : null}
        <Field {...ask.forMe} value={page.forMe} onChangeText={(forMe) => change({ forMe })} />
        <More label={notes.always}>
          <Groups>
            <Field label={ask.glad} value={page.glad} onChangeText={(glad) => change({ glad })} />
            <Field {...ask.cant} value={page.cant} onChangeText={(cant) => change({ cant })} />
            {together ? (
              <Field
                {...ask.agreed}
                value={page.agreed}
                onChangeText={(agreed) => change({ agreed })}
              />
            ) : null}
          </Groups>
        </More>
        {Platform.OS === "web" ? (
          <T as="small" tone="inkSoft">
            {ask.browser}
          </T>
        ) : null}
      </Groups>
    </Screen>
  );
}

const OTHER = "other";

/** Today, tomorrow, the weekend, or any day after. Tapping the day again takes it off. */
function WhichDay({
  value,
  today,
  onChange,
}: {
  value: DateKey | "";
  today: DateKey;
  onChange: (day: DateKey | "") => void;
}) {
  const { ask } = useTheirWords().visit;
  const tomorrow = addDays(today, 1);
  const weekend = [6, 0]
    .map((day) => addDays(today, (day - weekdayOf(today) + 7) % 7))
    .filter((day) => day > tomorrow)
    .sort();
  const near = [
    { value: today, label: ask.days.today },
    { value: tomorrow, label: ask.days.tomorrow },
    ...weekend.map((day) => ({ value: day, label: formatDate(day, { weekday: "long" }) })),
  ];
  const isNear = near.some((day) => day.value === value);
  const [other, setOther] = useState(!!value && !isNear);
  const month = useReveal(other);
  const otherDay =
    value && !isNear ? formatDate(value, { month: "long", day: "numeric" }) : ask.days.other;
  const pick = ([day]: string[]) => {
    setOther(day === OTHER);
    if (day !== OTHER) onChange(day ?? "");
  };
  return (
    <Group label={ask.when}>
      <Chips
        single
        label={ask.when}
        options={[...near, { value: OTHER, label: otherDay }]}
        value={other ? [OTHER] : value ? [value] : []}
        onChange={pick}
      />
      {other ? (
        <View ref={month}>
          <DayPicker label={ask.when} min={today} value={value || null} onChange={onChange} />
        </View>
      ) : null}
    </Group>
  );
}

/** One of a list, without the words to say, which come on the page. Tapping it again takes it off. */
function Pick({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Choice[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Group label={label}>
      <ChoiceList
        label={label}
        options={options.map((o) => ({ value: o.value, label: o.label }))}
        value={value || null}
        onChange={(picked) => onChange(picked === value ? "" : picked)}
      />
    </Group>
  );
}
