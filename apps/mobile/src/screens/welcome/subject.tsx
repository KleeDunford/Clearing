import { T } from "@/components";

/** What a question is about, over it: the thing in their hand, their room, or the set it is in. */
export function Subject({ children }: { children: string }) {
  return (
    <T as="label" tone="brand">
      {children}
    </T>
  );
}
