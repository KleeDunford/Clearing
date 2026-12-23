import { roomWords } from "@clearing/content/rooms";
import { formatDate, ratingsOf } from "@clearing/core";
import type { Room, RoomRating } from "@clearing/core";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, More, T } from "@/components";
import { useData, useToday } from "@/data";
import { space, useTheme } from "@/theme";
import { Said } from "./said";

const SHOWN = 3;

/** How the room has been, newest first, in the words the person picked. No chart and no numbers. */
export function Ratings({ room }: { room: Room }) {
  const router = useRouter();
  const words = roomWords.room;
  const ratings = ratingsOf(useData(), room.id).reverse();
  const older = ratings.slice(SHOWN);
  return (
    <View style={styles.wrap}>
      <T as="heading">{words.history}</T>
      {ratings.length ? null : <T tone="inkSoft">{roomWords.card.use(null)}</T>}
      {ratings.slice(0, SHOWN).map((r) => (
        <Entry key={r.id} rating={r} />
      ))}
      {older.length ? (
        <More label={words.earlier}>
          {older.map((r) => (
            <Entry key={r.id} rating={r} />
          ))}
        </More>
      ) : null}
      <Button
        kind="secondary"
        label={words.rate}
        onPress={() => router.push(`/room/${room.id}?rate=room`)}
      />
    </View>
  );
}

function Entry({ rating }: { rating: RoomRating }) {
  const { color } = useTheme();
  const thisYear = useToday().slice(0, 4) === rating.journalDate.slice(0, 4);
  return (
    <View style={[styles.entry, { borderLeftColor: color.line }]}>
      <T as="small" tone="inkQuiet">
        {formatDate(rating.journalDate, {
          month: "long",
          day: "numeric",
          year: thisYear ? undefined : "numeric",
        })}
      </T>
      <T>{roomWords.card.use(rating.use)}</T>
      {rating.note ? <Said>{rating.note}</Said> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.l, marginTop: space.l },
  entry: { gap: 2, borderLeftWidth: 2, paddingLeft: space.m },
});
