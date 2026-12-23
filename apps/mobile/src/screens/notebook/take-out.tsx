import { notebookWords } from "@clearing/content/notebook";
import { useState } from "react";
import { Button, Confirm } from "@/components";

/** "Take it out", for an entry that is already in the notebook. Always asks first. */
export function TakeOut({
  words = notebookWords.confirmDelete,
  onTakeOut,
}: {
  words?: typeof notebookWords.confirmDelete;
  onTakeOut: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button kind="quiet" label={notebookWords.remove} onPress={() => setAsking(true)} />
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={words.title}
        body={words.body}
        confirmLabel={words.yes}
        cancelLabel={words.no}
        danger
        onConfirm={() => {
          setAsking(false);
          onTakeOut();
        }}
      />
    </>
  );
}
