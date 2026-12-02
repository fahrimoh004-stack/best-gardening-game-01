// Tiny WebAudio sound kit: every effect is a short oscillator or noise burst
// synthesized at play time, so the game ships no audio files at all.

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function noise(seconds, volume, lowFreq) {
  const ctx = audio();
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export const sfx = {
  plant() {
    tone(320, 0.09, 'sine', 0.12, 0, 210);
  },
  water() {
    noise(0.28, 0.1, 1400);
    tone(520, 0.12, 'sine', 0.05, 0.02, 340);
  },
  harvest() {
    tone(660, 0.1, 'triangle', 0.14);
    tone(880, 0.14, 'triangle', 0.14, 0.08);
    tone(1320, 0.18, 'triangle', 0.1, 0.16);
  },
  coin() {
    tone(990, 0.07, 'square', 0.05);
    tone(1320, 0.1, 'square', 0.05, 0.06);
  },
  snail() {
    tone(180, 0.16, 'sawtooth', 0.07, 0, 90);
  },
  wither() {
    tone(220, 0.3, 'sawtooth', 0.08, 0, 110);
  },
  click() {
    tone(700, 0.05, 'sine', 0.08);
  },
  season() {
    tone(523, 0.12, 'triangle', 0.1);
    tone(784, 0.16, 'triangle', 0.1, 0.1);
  },
  gameOver() {
    tone(392, 0.22, 'triangle', 0.12);
    tone(311, 0.22, 'triangle', 0.12, 0.2);
    tone(233, 0.4, 'triangle', 0.12, 0.4);
  },
};
