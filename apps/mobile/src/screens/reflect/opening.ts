/** Words in single quotes that began and haven't ended: 'Dark, quiet, mouse. */
const unfinished = (text: string) =>
  (text.match(/(?:^|\s)['‘]/g)?.length ?? 0) > (text.match(/[.,?!]['’]/g)?.length ?? 0);

/**
 * The first sentence of what a visitor says, or two when the first is as short as "Good evening."
 * It never stops inside something they are quoting.
 */
export function opening(text: string): string {
  const [first = text, ...rest] = text.split(/(?<=[.?!]['’”]?) /);
  let said = first;
  while (unfinished(said) && rest.length) said += ` ${rest.shift()}`;
  const more = `${said} ${rest[0] ?? ""}`.trim();
  return said.length < 30 && !unfinished(more) ? more : said;
}
