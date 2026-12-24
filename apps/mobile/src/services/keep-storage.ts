/** An app keeps what it saves until somebody deletes it. (Browsers: keep-storage.web.ts.) */
export async function askToKeep(): Promise<void> {}
export function askToKeepFirstWords() {}
/** Only a browser can say. */
export const useKept = (): boolean => false;
