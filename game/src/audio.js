// audio.js — tiny WebAudio synth: chimes for finds (rising with the streak),
// a soft buzz for wrong clicks, a shimmer for hints, a fanfare for a plate.
// No audio files, no network. Created lazily on first user gesture.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { at = 0, dur = 0.22, type = 'sine', gain = 0.16 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export const sound = {
  unlock() { ensureContext(); },
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  found(streak) {
    const base = PENTA[Math.min(streak, PENTA.length - 1)];
    tone(base, { dur: 0.28, type: 'triangle', gain: 0.2 });
    tone(base * 1.5, { at: 0.07, dur: 0.32, type: 'sine', gain: 0.16 });
    tone(base * 2, { at: 0.14, dur: 0.4, type: 'sine', gain: 0.1 });
  },
  wrong() {
    tone(146.83, { dur: 0.24, type: 'sawtooth', gain: 0.07 });
    tone(138.59, { at: 0.05, dur: 0.26, type: 'sawtooth', gain: 0.06 });
  },
  hint() {
    for (let i = 0; i < 4; i++) tone(PENTA[4 + i] * 1.5, { at: i * 0.06, dur: 0.3, gain: 0.08 });
  },
  tick() { tone(1174.66, { dur: 0.07, type: 'square', gain: 0.045 }); },
  plateComplete() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) =>
      tone(f, { at: i * 0.11, dur: 0.55, type: 'triangle', gain: 0.18 }));
    tone(1567.98, { at: 0.58, dur: 0.9, gain: 0.14 });
  },
  timeUp() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) =>
      tone(f, { at: i * 0.16, dur: 0.4, type: 'triangle', gain: 0.15 }));
  },
};
