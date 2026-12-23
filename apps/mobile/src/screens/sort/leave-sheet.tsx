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
    <Sheet open={open} onClose={onStay} title={words.title} closeButton={false}>
      <T>{words.body}</T>
      <Button label={words.keep} onPress={onKeep} />
      <Button label={words.leave} kind="secondary" onPress={onDrop} />
      <Button label={words.stay} kind="quiet" onPress={onStay} />
    </Sheet>
  );
}
