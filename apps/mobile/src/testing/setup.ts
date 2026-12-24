import { setDoubleTap } from "@/components/steady";

// Tests press faster than any hand. A test about a double tap turns this on for itself.
setDoubleTap(0);

// The mark that keeps "let-go" on one line can't be seen, and a test would have to write it.
jest.mock("@/components/joiner", () => ({ JOINER: "" }));
