/**
 * Water sounds, made in the browser with the Web Audio API, so there are no audio files to
 * download or license. Sound is on by default and the visitor can switch it off in the menu.
 * Browsers only allow sound after the visitor has tapped or clicked something on the page,
 * so anything that would play before that is simply skipped.
 */

const KEY = "sound";
const CHANGE_EVENT = "sound-change";

type ActivationNavigator = Navigator & { userActivation?: { hasBeenActive: boolean } };
type LegacyWindow = Window & { webkitAudioContext?: typeof AudioContext };

let remembered: boolean | null = null;
let context: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let lastDrop = 0;

export function soundEnabled(): boolean {
  if (remembered !== null) return remembered;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(on: boolean): void {
  remembered = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // The choice still applies for this visit when storage is blocked.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** For useSyncExternalStore: tells React when the choice changes, here or in another tab. */
export function subscribeSound(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    remembered = null;
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function engine(): { audio: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined" || !soundEnabled()) return null;

  const activation = (navigator as ActivationNavigator).userActivation;
  if (activation && !activation.hasBeenActive) return null;

  if (!context) {
    const Ctor = window.AudioContext ?? (window as LegacyWindow).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0.55;
    master.connect(context.destination);
  }
  if (context.state === "suspended") void context.resume();
  return master ? { audio: context, out: master } : null;
}

function noiseBuffer(audio: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === audio.sampleRate) return noise;
  const length = audio.sampleRate * 2;
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  noise = buffer;
  return buffer;
}

/** One "bloop": a short tone that rises quickly and fades, like a drop landing in water. */
function bloop(audio: AudioContext, out: AudioNode, start: number, pitch: number, level: number): void {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(pitch, start);
  osc.frequency.exponentialRampToValueAtTime(pitch * 2.4, start + 0.07);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(level, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
  osc.connect(gain);
  gain.connect(out);
  osc.start(start);
  osc.stop(start + 0.32);
}

/**
 * A single water drop. A higher pitch sounds lighter, a lower one heavier.
 * Calls closer than a tenth of a second apart are dropped, so a burst of events stays gentle.
 */
export function playDrop(pitch = 1, ripple = true): void {
  const ready = engine();
  if (!ready) return;
  const now = performance.now();
  if (now - lastDrop < 90) return;
  lastDrop = now;

  const { audio, out } = ready;
  const start = audio.currentTime;
  const base = 520 * pitch * (0.92 + Math.random() * 0.16);
  bloop(audio, out, start, base, 0.34);
  if (ripple) bloop(audio, out, start + 0.13, base * 0.96, 0.1);
}

/**
 * Water rushing through a pipe: filtered noise that swells, runs, and eases away.
 * `delay` and `seconds` are in seconds.
 */
export function playRush(seconds = 2.4, level = 1, delay = 0): void {
  const ready = engine();
  if (!ready) return;

  const { audio, out } = ready;
  const start = audio.currentTime + delay;
  const end = start + seconds;
  const peak = 0.2 * level;

  const body = audio.createBufferSource();
  body.buffer = noiseBuffer(audio);
  body.loop = true;

  const band = audio.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.6;
  band.frequency.setValueAtTime(500, start);
  band.frequency.linearRampToValueAtTime(1600, start + seconds * 0.45);
  band.frequency.linearRampToValueAtTime(1000, end);

  const soften = audio.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 4200;

  const swell = audio.createGain();
  swell.gain.setValueAtTime(0.0001, start);
  swell.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.5, seconds * 0.3));
  swell.gain.setValueAtTime(peak, Math.max(start + 0.5, end - 0.6));
  swell.gain.exponentialRampToValueAtTime(0.0001, end);

  // A slow wobble in the volume, so the flow does not sound like a steady hiss.
  const wobble = audio.createOscillator();
  const wobbleDepth = audio.createGain();
  wobble.frequency.value = 5.5;
  wobbleDepth.gain.value = peak * 0.18;
  wobble.connect(wobbleDepth);
  wobbleDepth.connect(swell.gain);

  // A thin layer of spray on top.
  const spray = audio.createBufferSource();
  spray.buffer = noiseBuffer(audio);
  spray.loop = true;
  spray.loopStart = 0.7;
  const bright = audio.createBiquadFilter();
  bright.type = "highpass";
  bright.frequency.value = 3200;
  const sprayLevel = audio.createGain();
  sprayLevel.gain.setValueAtTime(0.0001, start);
  sprayLevel.gain.exponentialRampToValueAtTime(peak * 0.22, start + 0.6);
  sprayLevel.gain.exponentialRampToValueAtTime(0.0001, end);

  body.connect(band);
  band.connect(soften);
  soften.connect(swell);
  swell.connect(out);
  spray.connect(bright);
  bright.connect(sprayLevel);
  sprayLevel.connect(out);

  for (const node of [body, spray, wobble]) {
    node.start(start);
    node.stop(end + 0.1);
  }
}
