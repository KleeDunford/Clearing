import { kitWords } from "@clearing/content/kit";
import { Notice } from "@/components";
import { useStoreState } from "@/data";

/** Said plainly when this browser forgets everything as the page closes. */
export function NotDurable() {
  const { durable } = useStoreState();
  return durable ? null : (
    <Notice kind="problem" title={kitWords.notDurable.title}>
      {kitWords.notDurable.body}
    </Notice>
  );
}
