import { useRef } from "react";
import type { ReactNode } from "react";
import { Button, LeftHere, Screen } from "@/components";
import type { PageDraft } from "@/data";

/**
 * One page to fill in: a memory, a rule, a Maybe box. Save stays at the bottom. Every way
 * back is open, because what they wrote and didn't save is kept: see useDraft.
 */
export function FormPage({
  title,
  help,
  saveLabel,
  missing,
  draft,
  busy,
  sheet,
  onSave,
  onLeave,
  children,
}: {
  title: string;
  help?: string;
  saveLabel: string;
  /** What to say when Save is pressed too early. Null when it can be saved. */
  missing?: string | null;
  draft: PageDraft;
  /** Something is still on its way in, such as a photo. Save waits for it. */
  busy?: boolean;
  /** It is a step of something longer: see <Screen>. */
  sheet?: boolean;
  onSave: () => void;
  onLeave: () => void;
  children: ReactNode;
}) {
  const saved = useRef(false);
  /** Once: a second tap would save a second one. */
  const save = () => {
    if (saved.current) return;
    saved.current = true;
    onSave();
  };

  return (
    <Screen
      title={title}
      lede={help}
      back={onLeave}
      sheet={sheet}
      footer={<Button label={saveLabel} busy={busy} needs={missing ?? false} onPress={save} />}
    >
      <LeftHere draft={draft} />
      {children}
    </Screen>
  );
}
