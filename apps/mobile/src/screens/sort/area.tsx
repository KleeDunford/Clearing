import {
  activeRooms,
  FIRST_TRY_MINUTES,
  markPlace,
  SORT_MINUTES,
  sortAgain,
  sortNext,
  startedPlaces,
  suggestSession,
  UNTIL_I_STOP,
} from "@clearing/core";
import type { Id, StartedPlace } from "@clearing/core";
import { toOptions } from "@clearing/content/pause";
import { roomWords } from "@clearing/content/rooms";
import {
  categoryLabels,
  minutesLabel,
  placeName,
  sortWords,
  startedWords,
  suggestionLine,
} from "@clearing/content/sort";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  ChoiceList,
  Chips,
  Field,
  Group,
  Groups,
  Icon,
  LinkRow,
  List,
  say,
  Sheet,
  T,
  Tap,
} from "@/components";
import { ShowCurrent } from "@/components/current";
import { commit, store, useData } from "@/data";
import { now } from "@/services/clock";
import { radius, space, useTheme } from "@/theme";
import { AddRoomSheet } from "../rooms/room-picker";
import type { StepProps } from "./session";

const words = sortWords.area;
const LENGTHS = [FIRST_TRY_MINUTES, ...SORT_MINUTES, UNTIL_I_STOP].map((value) => ({
  value,
  label: minutesLabel(value),
}));
/** More would push the question off the page. The rest are with their rooms. */
const MOST_PLACES = 2;

/** Where. Everything else on the page is filled in, so a name and one press are enough. */
export function AreaStep(step: StepProps) {
  const { draft, edit } = step;
  const data = useData();
  const rooms = activeRooms(data).map((r) => ({ value: r.id, label: r.name }));
  const [adding, setAdding] = useState(false);
  return (
    <Groups>
      <GoAgain {...step} />
      <Field
        label={words.areaLabel}
        placeholder={words.areaPlaceholder}
        value={draft.area}
        onChangeText={(area) => edit({ area })}
        returnKeyType="done"
        maxLength={60}
      />
      <Group label={words.roomLabel}>
        {rooms.length ? (
          <Chips
            single
            label={words.roomLabel}
            options={rooms}
            value={draft.roomId ? [draft.roomId] : []}
            onChange={([roomId = null]) => edit({ roomId })}
          />
        ) : null}
        <Button
          kind="quiet"
          label={roomWords.picker.first}
          onPress={() => setAdding(true)}
          style={styles.add}
        />
      </Group>
      <Size {...step} />
      <AddRoomSheet
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(roomId) => edit({ roomId })}
      />
    </Groups>
  );
}

export const areaButtons = ({ move }: StepProps) => ({ next: { onPress: () => move(sortNext) } });

/** Spots they began and left. One press fills everything in and goes on to the last page before the clock. */
function GoAgain({ draft, move }: StepProps) {
  const data = useData();
  const { color } = useTheme();
  // Read as the page opens, so that the one they take off the list leaves a way back behind.
  const [places] = useState(() =>
    // Not once this sort has begun somewhere.
    draft.trail.length > 1 || draft.timer.counted
      ? []
      : startedPlaces(store.getData())
          .filter((p): p is StartedPlace & { sortId: Id } => !!p.sortId && p.sortId !== draft.id)
          .slice(0, MOST_PLACES),
  );
  if (!places.length) return null;
  const mark = (id: Id, unfinished: boolean) =>
    void commit(markPlace(store.getData(), id, unfinished, now()));
  return (
    <Group label={startedWords.title}>
      <List label={startedWords.title} style={{ borderTopWidth: 1, borderTopColor: color.line }}>
        {places.map((place) => {
          const name = placeName(place, data.rooms[place.roomId ?? ""]?.name);
          const gone = !data.sorts[place.sortId]?.unfinished;
          return (
            <View key={place.sortId} style={[styles.place, { borderBottomColor: color.line }]}>
              {gone ? (
                <>
                  <T as="small" tone="inkSoft" style={styles.fill}>
                    {startedWords.gone(name)}
                  </T>
                  <Button
                    kind="quiet"
                    label={startedWords.putBack}
                    onPress={() => mark(place.sortId, true)}
                    style={styles.putBack}
                  />
                </>
              ) : (
                <>
                  <View style={styles.fill}>
                    <LinkRow
                      first
                      title={name}
                      detail={startedWords.line(place)}
                      onPress={() => move((d) => sortAgain(store.getData(), d, place))}
                    />
                  </View>
                  <Tap
                    accessibilityLabel={startedWords.finished(name)}
                    onPress={() => {
                      mark(place.sortId, false);
                      say(startedWords.gone(name));
                    }}
                    style={styles.finished}
                  >
                    <Icon name="x" size={20} color={color.inkSoft} />
                  </Tap>
                </>
              )}
            </View>
          );
        })}
      </List>
    </Group>
  );
}

/** How long, and what kind of things: chosen for them, in one row. */
function Size({ draft, edit }: StepProps) {
  const [suggested] = useState(() => suggestSession(store.getData(), now()));
  const [open, setOpen] = useState(false);
  const title = words.size(draft.minutes, draft.category);
  return (
    <>
      <LinkRow
        boxed
        title={title}
        heard={words.changeSize(title)}
        // Once they pick another length, the reason for the first idea no longer fits.
        detail={draft.minutes === suggested.minutes ? suggestionLine(suggested) : undefined}
        end={
          <T as="label" tone="brand">
            {words.change}
          </T>
        }
        onPress={() => setOpen(true)}
      />
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={words.sizeTitle}
        closeButton={false}
        buttons={<Button label={words.sizeDone} onPress={() => setOpen(false)} />}
      >
        <Groups>
          <Group label={words.minutesLabel}>
            <Chips
              single
              label={words.minutesLabel}
              options={LENGTHS}
              value={[draft.minutes]}
              onChange={([minutes]) => minutes && edit({ minutes })}
            />
          </Group>
          <Group label={words.categoryLabel}>
            {/* It opens at the top, where the minutes are, and not at the kind that is chosen. */}
            <ShowCurrent value={null}>
              <ChoiceList
                label={words.categoryLabel}
                options={toOptions(categoryLabels)}
                value={draft.category}
                onChange={(category) => edit({ category })}
              />
            </ShowCurrent>
          </Group>
        </Groups>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  add: { alignSelf: "flex-start", paddingHorizontal: 0, minHeight: 48 },
  place: { flexDirection: "row", alignItems: "center", gap: space.s, borderBottomWidth: 1 },
  fill: { flex: 1 },
  putBack: { paddingHorizontal: 0 },
  finished: { alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
});
