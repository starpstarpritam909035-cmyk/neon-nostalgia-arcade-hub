let ctx: AudioContext | null = null;
let sfxOn = true;
let musicOn = false;
let musicTimer: ReturnType<typeof setInterval> | null = null;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ac();
}

function tone(f: number, d: number, type: OscillatorType = "sine", v = 0.2, when = 0, to?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + d + 0.05);
}

function noise(d: number, v: number, when = 0, freq = 2000) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const len = Math.max(1, Math.floor(c.sampleRate * d));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = v;
  s.connect(f).connect(g).connect(c.destination);
  s.start(t);
}

function wah(f: number, to: number, d: number, when: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const lfo = c.createOscillator();
  const lg = c.createGain();
  const g = c.createGain();
  const filt = c.createBiquadFilter();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f, t);
  o.frequency.linearRampToValueAtTime(to, t + d);
  lfo.frequency.value = 7;
  lg.gain.value = d > 0.5 ? 9 : 0;
  lfo.connect(lg).connect(o.frequency);
  filt.type = "lowpass";
  filt.frequency.setValueAtTime(400, t);
  filt.frequency.linearRampToValueAtTime(1800, t + 0.1);
  filt.frequency.linearRampToValueAtTime(500, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(filt).connect(g).connect(c.destination);
  o.start(t);
  lfo.start(t);
  o.stop(t + d + 0.05);
  lfo.stop(t + d + 0.05);
}

const guard = (fn: () => void) => () => {
  if (sfxOn) fn();
};

export const sfx = {
  click: guard(() => tone(700, 0.06, "square", 0.06)),
  dice: guard(() => {
    for (let i = 0; i < 7; i++) noise(0.05, 0.6, i * 0.065, 1500 + Math.random() * 3000);
    tone(120, 0.5, "sine", 0.8, 0.48, 35);
    noise(0.15, 0.7, 0.48, 160);
  }),
  move: guard(() => {
    tone(1500, 0.03, "square", 0.06);
    noise(0.04, 0.3, 0, 5000);
  }),
  capture: guard(() => {
    tone(320, 0.18, "sawtooth", 0.15, 0, 70);
    noise(0.15, 0.5, 0, 700);
  }),
  fail: guard(() => {
    wah(392, 370, 0.3, 0);
    wah(370, 349, 0.3, 0.35);
    wah(349, 330, 0.3, 0.7);
    wah(330, 290, 1.0, 1.05);
  }),
  win: guard(() => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, "triangle", 0.2, i * 0.11))),
  card: guard(() => noise(0.07, 0.4, 0, 3200)),
  coin: guard(() => tone(950, 0.06, "triangle", 0.15)),
};

const MELODY = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587];
const BASS = [131, 175, 131, 196];

function startMusic() {
  if (musicTimer) return;
  let step = 0;
  musicTimer = setInterval(() => {
    const c = ac();
    if (!c || c.state !== "running") return;
    tone(MELODY[step % MELODY.length], 0.16, "square", 0.025);
    if (step % 4 === 0) tone(BASS[(step / 4) % BASS.length], 0.4, "triangle", 0.06);
    step++;
  }, 190);
}
function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}

export function setAudio(opts: { sfx: boolean; music: boolean }) {
  sfxOn = opts.sfx;
  if (opts.music !== musicOn || (opts.music && !musicTimer)) {
    musicOn = opts.music;
    if (musicOn) startMusic();
    else stopMusic();
  }
}
