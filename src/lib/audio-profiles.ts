import type { DeathSound, DiceSound, MusicTrack, ThemeId } from "./store";
export const DEATH_SOUNDS: { id: DeathSound; name: string }[] = [
  { id: "funny", name: "Funny Death Mode" }, { id: "serious", name: "Serious Death Mode" },
];
export const DICE_SOUNDS: { id: DiceSound; name: string }[] = [
  { id: "thampi", name: "Heavy Thampi Bass" }, { id: "rattle", name: "Classic Dice Cup Rattle" }, { id: "digital", name: "Digital Tick" },
];
export const AUDIO_PROFILES: Record<ThemeId, { bass: number; pitch: number; wave: OscillatorType; beat: number }> = {
  retro: { bass: 58, pitch: 1, wave: "square", beat: 190 },
  futuristic: { bass: 42, pitch: 0.75, wave: "sawtooth", beat: 165 },
  jungle: { bass: 72, pitch: 0.9, wave: "triangle", beat: 240 },
  indian: { bass: 65, pitch: 1.12, wave: "sine", beat: 205 },
};
export const MUSIC_TRACKS: { id: MusicTrack; name: string; notes: number[] }[] = [
  { id: "arcade", name: "Arcade Days", notes: [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587] },
  { id: "night-drive", name: "Neon Night Drive", notes: [220, 330, 440, 523, 440, 330, 294, 392, 220, 330, 494, 587, 494, 392, 330, 294] },
  { id: "forest", name: "Forest Rhythm", notes: [392, 440, 523, 659, 523, 440, 392, 330, 392, 523, 587, 659, 587, 523, 440, 392] },
  { id: "festival", name: "Festival Groove", notes: [262, 294, 330, 392, 440, 392, 330, 294, 262, 330, 392, 523, 440, 392, 330, 262] },
];