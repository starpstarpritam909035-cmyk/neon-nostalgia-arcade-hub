export type CarromMode = "classic" | "points" | "blitz" | "practice";
export type CarromSkin = "indian" | "futuristic" | "jungle" | "desert" | "glass";
export type StrikerDecal = "star" | "dragon" | "skull" | "crest" | "tiger";
export type CoinKind = "w" | "b" | "q";
export interface CarromCoin { x: number; y: number; k: CoinKind }
export interface CarromState {
  coins: CarromCoin[];
  score: [number, number];
  turn: 0 | 1;
  mode: CarromMode;
  target: number;
  skin: CarromSkin;
  followTheme: boolean;
  decal: StrikerDecal;
  remaining: number;
  strikerX: number;
  strikerY: number;
}
export const BLITZ_SECONDS = 20;
/** Corner pocket centres in the 360-unit board space. */
export const POCKETS: [number, number][] = [[29, 29], [331, 29], [29, 331], [331, 331]];
/** Baseline each player flicks from, and the band the striker may be dragged across. */
export const BASELINE_BAND = 12;
export const BASELINE_MIN = 82;
export const BASELINE_MAX = 278;
export const baselineY = (turn: 0 | 1) => (turn === 0 ? 298 : 62);
/** Keep a dragged striker on its own baseline, sliding freely in both axes. */
export function clampToBaseline(x: number, y: number, turn: 0 | 1): [number, number] {
  const cy = baselineY(turn);
  return [
    Math.max(BASELINE_MIN, Math.min(BASELINE_MAX, x)),
    Math.max(cy - BASELINE_BAND, Math.min(cy + BASELINE_BAND, y)),
  ];
}
export const CARROM_MODES: { id: CarromMode; name: string }[] = [
  { id: "classic", name: "Classic" }, { id: "points", name: "Points" },
  { id: "blitz", name: "Blitz" }, { id: "practice", name: "Practice" },
];
export const CARROM_SKINS: { id: CarromSkin; name: string }[] = [
  { id: "indian", name: "Traditional Indian" }, { id: "futuristic", name: "Futuristic / Cyberpunk" },
  { id: "jungle", name: "Tropical Jungle" }, { id: "desert", name: "Desert Oasis" }, { id: "glass", name: "Minimalist Glass Core" },
];
export const STRIKER_DECALS: { id: StrikerDecal; name: string; symbol: string }[] = [
  { id: "star", name: "Star Emblem", symbol: "★" }, { id: "dragon", name: "Cyber Dragon", symbol: "♜" },
  { id: "skull", name: "Tiki Skull", symbol: "☠" }, { id: "crest", name: "Golden Crest", symbol: "♛" },
  { id: "tiger", name: "Tiger Strike", symbol: "虎" },
];
export function carromRack(): CarromCoin[] {
  const coins: CarromCoin[] = [{ x: 180, y: 180, k: "q" }];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    coins.push({ x: 180 + Math.cos(a) * 18.9, y: 180 + Math.sin(a) * 18.9, k: i % 2 ? "w" : "b" });
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + Math.PI / 12;
    coins.push({ x: 180 + Math.cos(a) * 36.9, y: 180 + Math.sin(a) * 36.9, k: i % 2 ? "b" : "w" });
  }
  return coins;
}
export function normalizeCarrom(initial?: Partial<CarromState>): CarromState {
  return {
    coins: initial?.coins ?? carromRack(), score: initial?.score ?? [0, 0], turn: initial?.turn ?? 0,
    mode: initial?.mode ?? "classic", target: Math.max(5, Math.min(100, initial?.target ?? 15)),
    skin: initial?.skin ?? "indian", followTheme: initial?.followTheme ?? true,
    decal: initial?.decal ?? "star", remaining: initial?.remaining ?? BLITZ_SECONDS,
    strikerX: initial?.strikerX ?? 180,
    strikerY: initial?.strikerY ?? baselineY(initial?.turn ?? 0),
  };
}
export function resolveCarromShot(state: CarromState, coins: CarromCoin[], pocketed: CoinKind[], foul: boolean) {
  if (state.mode === "practice") return { score: state.score, turn: state.turn, keep: true, winner: null, rerack: coins.length === 0 };
  const score: [number, number] = [...state.score];
  let keep = false;
  for (const kind of pocketed) {
    if (kind === "q") { score[state.turn] += 3; keep = true; }
    else if (kind === (state.turn === 0 ? "w" : "b")) { score[state.turn] += 1; keep = true; }
    else score[1 - state.turn] += 1;
  }
  if (foul) { score[state.turn] = Math.max(0, score[state.turn] - 1); keep = false; }
  const cleared = !coins.some((c) => c.k === "w") || !coins.some((c) => c.k === "b");
  let winner: number | null = null;
  if (state.mode === "points") {
    if (score[0] >= state.target || score[1] >= state.target) winner = score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
  } else if (cleared) winner = score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
  return { score, turn: (keep ? state.turn : 1 - state.turn) as 0 | 1, keep, winner, rerack: state.mode === "points" && cleared && winner === null };
}
export function expireCarromTurn(state: CarromState): CarromState {
  const turn = (state.turn === 0 ? 1 : 0) as 0 | 1;
  return state.mode === "blitz" ? { ...state, turn, remaining: BLITZ_SECONDS, strikerX: 180, strikerY: baselineY(turn) } : state;
}