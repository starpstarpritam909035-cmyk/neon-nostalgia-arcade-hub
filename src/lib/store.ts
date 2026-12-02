export type GameId = "ludo" | "snakes-ladders" | "chess" | "snake" | "carrom" | "solitaire" | "hearts" | "spades";
export type ThemeId = "retro" | "futuristic" | "jungle" | "indian";
export type LudoThemeId = "classic" | "cyberpunk" | "tiki";
export type MusicTrack = "arcade" | "night-drive" | "forest" | "festival";
export type DeathSound = "funny" | "serious";
export type DiceSound = "thampi" | "rattle" | "digital";

export const GAME_NAMES: Record<GameId, string> = {
  ludo: "Ludo",
  "snakes-ladders": "Snake & Ladders",
  chess: "Chess",
  snake: "Snake",
  carrom: "Carrom",
  solitaire: "Solitaire",
  hearts: "Hearts",
  spades: "Spades",
};

export interface Settings {
  theme: ThemeId;
  ludoTheme: LudoThemeId;
  music: boolean;
  sfx: boolean;
  musicTrack: MusicTrack;
  musicVolume: number;
  sfxVolume: number;
  deathSound: DeathSound;
  diceSound: DiceSound;
  bot: boolean;
  name: string;
  avatar: string;
}
export interface Stat {
  played: number;
  won: number;
  high: number;
}
export interface GameResult {
  won: boolean;
  score: number;
  message: string;
}
export interface GameProps<S> {
  initial?: S;
  onSave: (s: S) => void;
  onGameOver: (r: GameResult) => void;
  paused?: boolean;
  bot?: boolean;
  onBot?: (v: boolean) => void;
}

export const DEFAULT_SETTINGS: Settings = { theme: "retro", ludoTheme: "classic", music: false, sfx: true, musicTrack: "arcade", musicVolume: 40, sfxVolume: 75, deathSound: "serious", diceSound: "thampi", bot: true, name: "Player 1", avatar: "🕹️" };

function read<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
}
function write(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore quota */
  }
}

export const loadSettings = () => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>("90s:settings", {}) });
export const saveSettings = (s: Settings) => write("90s:settings", s);

export const loadStats = () => read<Partial<Record<GameId, Stat>>>("90s:stats", {});
export function recordStat(id: GameId, r: GameResult) {
  const all = loadStats();
  const s = all[id] ?? { played: 0, won: 0, high: 0 };
  all[id] = { played: s.played + 1, won: s.won + (r.won ? 1 : 0), high: Math.max(s.high, r.score) };
  write("90s:stats", all);
}

export interface SaveSlot {
  game: GameId;
  state: unknown;
  at: number;
}
export const getSave = () => read<SaveSlot | null>("90s:save", null);
export const setSave = (game: GameId, state: unknown) => write("90s:save", { game, state, at: Date.now() });
export const clearSave = () => {
  try {
    localStorage.removeItem("90s:save");
  } catch {
    /* ignore */
  }
};
