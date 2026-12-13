// audio.js — tiny WebAudio synth: no files, no network. Card snaps, harpoon
// thunks, coin chimes and a low sea-hum under everything. M mutes.

let ctx = null;
let muted = false;
let ambientNodes = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopAmbient();
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 800, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noise(0.08, 0.05, 2400); tone(660, 0.07, 'triangle', 0.05, 880); },
  attack() { noise(0.14, 0.12, 500); tone(140, 0.16, 'sawtooth', 0.07, 60); },
  block() { tone(320, 0.12, 'square', 0.05, 240); noise(0.06, 0.04, 1200); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.1, 90); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.09); },
  coin() { tone(1320, 0.09, 'square', 0.045); tone(1760, 0.14, 'square', 0.045, null, 0.07); },
  draft() { tone(587, 0.14, 'triangle', 0.09); tone(880, 0.2, 'triangle', 0.09, null, 0.1); },
  death() { tone(330, 0.4, 'triangle', 0.1, 55); noise(0.35, 0.06, 300); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)); },
  turn() { tone(440, 0.1, 'sine', 0.06, 554); },
  potion() { tone(740, 0.12, 'sine', 0.07, 1180); noise(0.1, 0.03, 3000, 0.05); },
  select() { tone(880, 0.05, 'sine', 0.04); },
  error() { tone(160, 0.14, 'square', 0.05, 120); },
};

// A slow two-oscillator swell, like wind over a harbour at night.
export function startAmbient() {
  if (muted || ambientNodes) return;
  const ac = ensureCtx();
  if (!ac) return;
  const gain = ac.createGain();
  gain.gain.value = 0.018;
  const oscA = ac.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.value = 73.4; // D2
  const oscB = ac.createOscillator();
  oscB.type = 'sine';
  oscB.frequency.value = 110.2; // A2, slightly detuned
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.008;
  lfo.connect(lfoGain).connect(gain.gain);
  oscA.connect(gain);
  oscB.connect(gain);
  gain.connect(ac.destination);
  oscA.start();
  oscB.start();
  lfo.start();
  ambientNodes = { gain, oscA, oscB, lfo };
}

export function stopAmbient() {
  if (!ambientNodes) return;
  const { gain, oscA, oscB, lfo } = ambientNodes;
  try {
    gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    setTimeout(() => { oscA.stop(); oscB.stop(); lfo.stop(); }, 350);
  } catch { /* already stopped */ }
  ambientNodes = null;
}
