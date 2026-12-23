/**
 * The end of a sort's time, in a browser: two soft notes, like a spoon on a cup, and a short buzz
 * where the phone's browser has one. No file and no permission: the notes are made here.
 */
let audio: AudioContext | undefined;

/** Browsers let a page make a sound once it has been touched. Called as the sorting begins. */
export function readyChime() {
  try {
    audio ??= new AudioContext();
  } catch {
    return; // No sound here. The words are still said and shown.
  }
  const wake = () => void audio?.resume().catch(() => {});
  wake();
  document.addEventListener("click", wake, { once: true });
  return () => document.removeEventListener("click", wake);
}

export function chime() {
  navigator.vibrate?.([120, 200, 120]);
  if (audio?.state !== "running") return;
  note(audio, 659, 0);
  note(audio, 880, 0.35);
}

/** One note that comes up at once and fades away, quieter than speech. */
function note(on: AudioContext, pitch: number, after: number) {
  const at = on.currentTime + after;
  const tone = on.createOscillator();
  const volume = on.createGain();
  tone.frequency.value = pitch;
  volume.gain.setValueAtTime(0.0001, at);
  volume.gain.exponentialRampToValueAtTime(0.16, at + 0.02);
  volume.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
  tone.connect(volume).connect(on.destination);
  tone.start(at);
  tone.stop(at + 1.5);
}
