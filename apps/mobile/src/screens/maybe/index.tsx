import { closedMaybeBoxes, isDueBox, maybeRevisitDate, openMaybeBoxes } from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeDecidedLine, maybeWords } from "@clearing/content/maybe";
import { useRouter } from "expo-router";
import { Button, Empty, Line, Lines, Screen, Section, Sections } from "@/components";
import { useData, useToday } from "@/data";
import { BoxLabel } from "./box-fields";

/** /maybe. The boxes whose day has come, the ones still waiting, and what the others showed. */
export function MaybeBoxesScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const open = openMaybeBoxes(data);
  const due = open.filter((b) => isDueBox(b, today));
  const waiting = open.filter((b) => !isDueBox(b, today));
  const decided = closedMaybeBoxes(data);
  const parts: { title: string; boxes: MaybeBox[]; detail: (box: MaybeBox) => string }[] = [
    { title: maybeWords.dueTitle, boxes: due, detail: (b) => b.where },
    {
      title: maybeWords.waitingTitle,
      boxes: waiting,
      detail: (b) => maybeWords.opensOn(b.revisitOn),
    },
    { title: maybeWords.decidedTitle, boxes: decided, detail: maybeDecidedLine },
  ];
  const add = () => router.push("/maybe/new");

  if (!open.length && !decided.length)
    return (
      <Screen back title={maybeWords.title}>
        <Empty
          art="box"
          title={maybeWords.empty.title}
          body={maybeWords.empty.body}
          example={
            <BoxLabel small label={maybeWords.empty.example} revisitOn={maybeRevisitDate(today)} />
          }
        >
          <Button label={maybeWords.add} onPress={add} />
        </Empty>
      </Screen>
    );

  return (
    <Screen
      back
      title={maybeWords.title}
      lede={maybeWords.lede}
      footer={
        <Button kind={due.length ? "secondary" : "primary"} label={maybeWords.add} onPress={add} />
      }
    >
      <Sections>
        {parts
          .filter(({ boxes }) => boxes.length)
          .map(({ title, boxes, detail }) => (
            <Section key={title} title={title}>
              <Lines label={title}>
                {boxes.map((box) => (
                  <Line
                    key={box.id}
                    spot={boxes === due ? "box" : undefined}
                    title={box.label || maybeWords.noName}
                    detail={detail(box)}
                    onPress={() => router.push(`/maybe/${box.id}`)}
                  />
                ))}
              </Lines>
            </Section>
          ))}
      </Sections>
    </Screen>
  );
}
