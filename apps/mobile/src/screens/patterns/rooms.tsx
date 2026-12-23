import { patternWords } from "@clearing/content/patterns";
import { roomsOverTime } from "@clearing/core";
import type { Data, DateKey } from "@clearing/core";
import { View } from "react-native";
import { Chart } from "./charts/chart";
import { LevelLine } from "./charts/level-line";
import { dayName, dayShort } from "./dates";
import { Finding, Fold, Section } from "./section";

const words = patternWords.rooms;

/** A line for each room with enough ratings, and where the other rated rooms are now. */
export function RoomsSection({ data, today }: { data: Data; today: DateKey }) {
  const rooms = roomsOverTime(data);
  const lines = rooms.flatMap(({ room, line }) => (line.ready ? [{ room, line }] : []));
  const others = rooms.filter(({ latest, line }) => latest !== null && !line.ready);
  return (
    <Section title={words.title} summary={words.about}>
      <View>
        {lines.map(({ room, line }, i) => (
          <Fold
            key={room.id}
            title={room.name}
            finding={words.summary(line.from, line.to)}
            startOpen={i === 0}
            first={i === 0}
          >
            <Chart
              title={room.name}
              rows={line.points.map((p) => words.row(dayName(p.journalDate, today), p.use))}
              draw={(width) => (
                <LevelLine
                  values={line.points.map((p) => p.use)}
                  low={1}
                  high={5}
                  topWords={words.axis.top}
                  bottomWords={words.axis.bottom}
                  from={dayShort(line.points[0]!.journalDate, today)}
                  to={dayShort(line.points.at(-1)!.journalDate, today)}
                  width={width}
                />
              )}
            />
          </Fold>
        ))}
        {others.map(({ room, latest }) => (
          <Finding key={room.id} title={room.name} finding={words.latest(latest)} />
        ))}
      </View>
    </Section>
  );
}
