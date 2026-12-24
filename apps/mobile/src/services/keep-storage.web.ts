/**
 * Asks the browser not to clear what this site keeps when the device is short of room, or when
 * nobody has come by for a while. Most decide by themselves. Some ask the person, so it is asked at
 * the moment when the app has said why.
 */
export async function askToKeep(): Promise<void> {
  try {
    const { storage } = navigator;
    if (!(await storage.persisted())) await storage.persist();
  } catch {
    // An older browser, or a private window: there is still the backup file.
  }
}
