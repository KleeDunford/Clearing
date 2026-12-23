import { sortWords } from "@clearing/content/sort";
import { Button, Sheet, T } from "@/components";

const words = sortWords.close;

/** Asked when a session is closed before the end. */
export function LeaveSheet({
  open,
  onStay,
  onKeep,
  onDrop,
}: {
  open: boolean;
  onStay: () => void;
  onKeep: () => void;
  onDrop: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={onStay}
      title={words.title}
      closeButton={false}
      buttons={
        <>
          <Button label={words.keep} onPress={onKeep} />
          <Button label={words.stay} kind="secondary" onPress={onStay} />
          <Button label={words.leave} kind="danger" onPress={onDrop} />
        </>
      }
    >
      <T>{words.body}</T>
    </Sheet>
  );
}
