import {
  closedMaybeBoxes,
  comesUpOn,
  isDueBox,
  isLeavingBox,
  maybeRevisitDate,
  openMaybeBoxes,
} from "@clearing/core";
import type { MaybeBox } from "@clearing/core";
import { maybeDecidedLine, maybeWords } from "@clearing/content/maybe";
import { useRouter } from "expo-router";
import { Button, Empty, Line, Lines, Screen, Section, Sections } from "@/components";
import { useData, useToday } from "@/data";
import { BoxLabel } from "./box-fields";

/**
 * /maybe. The boxes whose day has come, the ones they let go that are still at home, the ones still
 * waiting, and what the others showed.
 */
export function MaybeBoxesScreen() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const open = openMaybeBoxes(data);
  const due = open.filter((b) => isDueBox(b, today));
  const waiting = open.filter((b) => !isDueBox(b, today));
  const closed = closedMaybeBoxes(data);
  const leaving = closed.filter(isLeavingBox);
  const decided = closed.filter((b) => !isLeavingBox(b));
  const parts: { title: string; boxes: MaybeBox[]; detail: (box: MaybeBox) => string }[] = [
    { title: maybeWords.dueTitle, boxes: due, detail: (b) => b.where },
    {
      title: maybeWords.leavingTitle,
      boxes: leaving,
      detail: (b) => (b.letGoPlan ? maybeWords.leaves(b.letGoPlan, today) : ""),
    },
    {
      title: maybeWords.waitingTitle,
      boxes: waiting,
      detail: (b) => maybeWords.opensOn(comesUpOn(b), today),
    },
    { title: maybeWords.decidedTitle, boxes: decided, detail: maybeDecidedLine },
  ];
  const add = () => router.push("/maybe/new");

  if (!open.length && !closed.length)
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
                    spot={boxes === due ? "box" : boxes === leaving ? "bundle" : undefined}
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
