/**
 * Splits what a visitor says into pages that fit the screen, so nobody has to scroll to read a few
 * sentences. Pages end at the end of a sentence and come out about the same length.
 */
export function pagesOf(text: string, fits: number): string[] {
  const sentences = text.match(/[^.?!]+[.?!]+['"”’)]*\s*|[^.?!]+$/g) ?? [text];
  const count = Math.min(sentences.length, Math.ceil(text.length / Math.max(fits, 1)));
  if (count <= 1) return [text];
  const pages: string[] = [];
  let page = "";
  let left = text.length;
  for (const sentence of sentences) {
    const share = left / (count - pages.length);
    // Turn the page when this sentence would take it further from an even share than stopping here.
    if (page && pages.length < count - 1 && page.length + sentence.length / 2 > share) {
      pages.push(page.trim());
      left -= page.length;
      page = "";
    }
    page += sentence;
  }
  return [...pages, page.trim()];
}
