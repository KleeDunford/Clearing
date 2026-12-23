import { startSync } from "./sync";

/** Runs once, after data has loaded. Each service adds its own start here. */
export function startServices() {
  startSync();
}
