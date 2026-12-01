// audio.js — sound with zero audio files: WebAudio oscillators only.
// Created lazily on the first user gesture (browsers block audio before that).
let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch { ctx = null; }
  return ctx;
}

export function unlockAudio() {
  const ac = ensure();
  // Browsers start the context suspended until a gesture; resume on first click.
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

/** One short tone: frequency, seconds, wave, volume. */
export function blip(freq, dur = 0.12, type = 'sine', vol = 0.12) {
  if (muted) return;
  const ac = ensure();
  if (!ac || ac.state === 'suspended') return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  } catch { /* audio is cosmetic; never break the game */ }
}

export const sfx = {
  gather() { blip(520, 0.1, 'triangle', 0.1); setTimeout(() => blip(780, 0.12, 'triangle', 0.1), 70); },
  craft() { blip(392, 0.1, 'square', 0.08); setTimeout(() => blip(523, 0.1, 'square', 0.08), 80); setTimeout(() => blip(659, 0.16, 'square', 0.08), 160); },
  hit() { blip(180, 0.08, 'sawtooth', 0.1); },
  kill() { blip(220, 0.1, 'sawtooth', 0.1); setTimeout(() => blip(110, 0.2, 'sawtooth', 0.1), 90); },
  hurt() { blip(140, 0.2, 'sawtooth', 0.14); },
  eat() { blip(660, 0.08, 'sine', 0.1); setTimeout(() => blip(880, 0.1, 'sine', 0.1), 70); },
  night() { blip(98, 0.5, 'sine', 0.14); setTimeout(() => blip(65, 0.7, 'sine', 0.12), 200); },
  dawn() { blip(330, 0.15, 'sine', 0.1); setTimeout(() => blip(440, 0.15, 'sine', 0.1), 120); setTimeout(() => blip(554, 0.25, 'sine', 0.1), 240); },
  storm() { blip(70, 0.6, 'sawtooth', 0.1); },
  over() { blip(220, 0.3, 'sine', 0.12); setTimeout(() => blip(174, 0.3, 'sine', 0.12), 280); setTimeout(() => blip(130, 0.7, 'sine', 0.12), 560); },
  error() { blip(160, 0.12, 'square', 0.08); },
  reveal() { blip(880, 0.15, 'sine', 0.12); setTimeout(() => blip(1174, 0.2, 'sine', 0.1), 90); },
  banish() { blip(660, 0.12, 'triangle', 0.12); setTimeout(() => blip(990, 0.25, 'triangle', 0.1), 100); },
};
