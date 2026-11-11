import { AUDIO_PROFILES, MUSIC_TRACKS } from "./audio-profiles";
import type { DeathSound, DiceSound, MusicTrack, ThemeId } from "./store";

let ctx: AudioContext | null = null;
let sfxOn = true;
let musicOn = false;
let theme: ThemeId = "retro";
let track: MusicTrack = "arcade";
let sfxVol = 0.75;
let musicVol = 0.4;
let deathSound: DeathSound = "serious";
let diceSound: DiceSound = "thampi";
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

function tone(f: number, d: number, type: OscillatorType = "sine", v = 0.2, when = 0, to?: number, bus = sfxVol) {
  const c = ac();
  if (!c || bus <= 0) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * bus), t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + d + 0.05);
}
function noise(d: number, v: number, when = 0, freq = 2000, bus = sfxVol) {
  const c = ac();
  if (!c || bus <= 0) return;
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
  g.gain.value = v * bus;
  s.connect(f).connect(g).connect(c.destination);
  s.start(t);
}
/** Filtered noise whose band slides from `from` to `to` Hz — the "shhh" glide of a hiss. */
function sweepNoise(d: number, v: number, when: number, from: number, to: number, bus = sfxVol) {
  const c = ac();
  if (!c || bus <= 0) return;
  const t = c.currentTime + when;
  const len = Math.max(1, Math.floor(c.sampleRate * d));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + d);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * bus), t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f).connect(g).connect(c.destination);
  s.start(t);
}
/** Heavy "Thampi Bass": deep sub drop plus a punchy low thump. */
function thampi(when = 0, strength = 1) {
  const p = AUDIO_PROFILES[theme];
  tone(p.bass * 2.2, 0.7, "sine", 0.9 * strength, when, p.bass * 0.55);
  tone(p.bass, 0.45, p.wave === "sine" ? "triangle" : p.wave, 0.22 * strength, when, p.bass * 0.7);
  noise(0.08, 0.45 * strength, when, 120);
}
const guard = (fn: () => void) => () => {
  if (sfxOn) fn();
};
const pf = () => AUDIO_PROFILES[theme];
function death() {
  if (deathSound === "funny") {
    tone(1500 * pf().pitch, 0.4, "sine", 0.13, 0, 160);
    tone(190 * pf().pitch, 0.35, "triangle", 0.18, 0.18, 65);
    tone(650 * pf().pitch, 0.12, "square", 0.045, 0.42, 1100);
  } else {
    thampi(0, 1.2);
    noise(0.2, 0.32, 0, 280 * pf().pitch);
    tone(210 * pf().pitch, 0.5, "sawtooth", 0.09, 0, 35);
  }
}

/**
 * Snake hiss ("SSSShhhhh!") played when a Ludo token is captured. Its master
 * gain is pushed 25% above a normal effect so it cuts clearly through the BGM.
 */
export const HISS_GAIN = 1.25;
function hiss() {
  const p = pf();
  const bus = sfxVol * HISS_GAIN;
  sweepNoise(0.5, 0.6, 0, 5200 * p.pitch, 1500 * p.pitch, bus);
  sweepNoise(0.45, 0.5, 0.28, 2600 * p.pitch, 620 * p.pitch, bus);
  tone(210 * p.pitch, 0.5, "sawtooth", 0.07, 0.26, 58 * p.pitch, bus);
  thampi(0.4, 0.7);
}

export const sfx = {
  click: guard(() => tone(620 * pf().pitch, 0.05, pf().wave, 0.04)),
  hiss: guard(hiss),
  dice: guard(() => {
    if (diceSound === "digital") {
      for (let i = 0; i < 7; i++) tone((1100 + i * 120) * pf().pitch, 0.025, "sine", 0.09, i * 0.055);
      tone(1800 * pf().pitch, 0.08, "triangle", 0.1, 0.42);
    } else {
      for (let i = 0; i < 6; i++) noise(0.045, 0.45, i * 0.06, (1200 + Math.random() * 2400) * pf().pitch);
      if (diceSound === "thampi") thampi(0.42, 1.1);
      else for (let i = 0; i < 4; i++) tone((340 + i * 80) * pf().pitch, 0.035, "triangle", 0.08, i * 0.1);
    }
  }),
  move: guard(() => {
    thampi(0, 0.42);
    tone(900 * pf().pitch, 0.025, pf().wave, 0.04);
  }),
  capture: guard(death),
  death: guard(death),
  fail: guard(() => {
    thampi(0, 1.1);
    [392, 370, 349, 294].forEach((f, i) => tone(f * pf().pitch, i === 3 ? 0.8 : 0.3, pf().wave, 0.1, i * 0.32, f * pf().pitch * 0.94));
  }),
  win: guard(() => {
    thampi(0, 1);
    [523, 659, 784, 1047].forEach((f, i) => tone(f * pf().pitch, 0.3, pf().wave, 0.13, 0.1 + i * 0.11));
  }),
  card: guard(() => noise(0.07, 0.35, 0, 3200 * pf().pitch)),
  coin: guard(() => {
    thampi(0, 0.55);
    tone(950 * pf().pitch, 0.06, pf().wave, 0.1);
  }),
};

function startMusic() {
  stopMusic();
  let step = 0;
  musicTimer = setInterval(() => {
    const c = ac();
    if (!c || c.state !== "running") return;
    const notes = (MUSIC_TRACKS.find((t) => t.id === track) ?? MUSIC_TRACKS[0]).notes;
    const p = pf();
    tone(notes[step % notes.length] * p.pitch, 0.15, p.wave, 0.035, 0, undefined, musicVol);
    if (step % 4 === 0) tone(p.bass * 2, 0.42, "sine", 0.22, 0, p.bass, musicVol);
    step++;
  }, pf().beat);
}
function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}

export function setAudio(opts: { sfx: boolean; music: boolean; theme?: ThemeId; musicTrack?: MusicTrack; musicVolume?: number; sfxVolume?: number; deathSound?: DeathSound; diceSound?: DiceSound }) {
  const restart = opts.music !== musicOn || opts.theme !== theme || opts.musicTrack !== track;
  sfxOn = opts.sfx;
  musicOn = opts.music;
  theme = opts.theme ?? theme;
  track = opts.musicTrack ?? track;
  deathSound = opts.deathSound ?? deathSound;
  diceSound = opts.diceSound ?? diceSound;
  sfxVol = (opts.sfxVolume ?? 75) / 100;
  musicVol = (opts.musicVolume ?? 40) / 100;
  if (!musicOn || musicVol <= 0) stopMusic();
  else if (restart || !musicTimer) startMusic();
}
