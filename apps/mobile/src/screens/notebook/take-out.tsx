import { notebookWords } from "@clearing/content/notebook";
import { useState } from "react";
import { Confirm, say } from "@/components";
import { GreyLink } from "./grey-link";

/** "Delete", for an entry that is already in the notebook: a small link at the end. Always asks first. */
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
      <GreyLink label={notebookWords.remove} onPress={() => setAsking(true)} />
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
          say(notebookWords.removed);
          onTakeOut();
        }}
      />
    </>
  );
}
