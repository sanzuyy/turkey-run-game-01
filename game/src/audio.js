// All sound is synthesized with the Web Audio API — no audio files.
// Each effect is a short oscillator blip, so the game stays fully offline.

let audioContext = null;
let muted = false;

function context() {
  if (audioContext === null) {
    const AudioCtor = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

/** Call once from a user gesture so the browser allows sound. */
export function unlockAudio() {
  context();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(startFreq, endFreq, seconds, kind, loudness) {
  if (muted) return;
  const ctx = context();
  if (ctx === null) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = kind;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + seconds);
  gain.gain.setValueAtTime(loudness, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sfx = {
  jump() { blip(280, 620, 0.16, 'square', 0.08); },
  duck() { blip(320, 180, 0.1, 'sine', 0.05); },
  corn() { blip(880, 1320, 0.09, 'sine', 0.09); },
  feather() { blip(660, 990, 0.12, 'triangle', 0.1); blip(990, 1480, 0.16, 'sine', 0.08); },
  hurt() { blip(220, 60, 0.28, 'sawtooth', 0.12); },
  stumble() { blip(180, 90, 0.2, 'sawtooth', 0.09); },
  caught() { blip(392, 98, 0.7, 'sawtooth', 0.12); },
  escaped() {
    [523, 659, 784, 1046].forEach((freq, index) => {
      window.setTimeout(() => blip(freq, freq, 0.22, 'triangle', 0.1), index * 130);
    });
  },
  click() { blip(700, 700, 0.05, 'square', 0.05); },
};
