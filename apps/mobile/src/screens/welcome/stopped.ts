/**
 * Whether they pressed "Stop for now" in the welcome. Until the app is opened again, Today then
 * offers to go on, instead of sending them straight back to where they wanted to leave.
 */
let stopped = false;
export const stopWelcome = () => {
  stopped = true;
};
export const welcomeStopped = () => stopped;
