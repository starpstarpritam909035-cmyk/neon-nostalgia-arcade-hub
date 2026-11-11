export const LUDO_PLAYERS = [0, 1, 2, 3] as const;
/** Board cell where each colour enters the shared track. */
export const LUDO_START = [0, 13, 26, 39];
/** Track cells marked with a star: tokens standing there cannot be captured. */
export const LUDO_SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
export function canRollLudo(player: number, turn: number, rolled: boolean, busy: boolean, players: number[]) {
  return players.includes(player) && player === turn && !rolled && !busy;
}
export function canMoveLudo(position: number, dice: number) {
  return position < 0 ? dice === 6 : position < 56 && position + dice <= 56;
}
/** Absolute track cell (0..51) of a token sitting `pos` steps along its own route. */
export function ludoAbsCell(player: number, pos: number) {
  return (LUDO_START[player] + pos) % 52;
}
/**
 * Cells a captured token slides back through, nearest first, until it rests in
 * its home yard. Long runs step two cells at a time so the rewind stays snappy.
 */
export function tokenRewindPath(pos: number): number[] {
  if (pos <= 0) return [-1];
  const step = pos > 24 ? 2 : 1;
  const out: number[] = [];
  for (let p = pos - step; p > 0; p -= step) out.push(p);
  out.push(0, -1);
  return out;
}
export const LADDERS: Record<number, number> = { 4: 25, 13: 46, 33: 49, 42: 63, 62: 81, 74: 92 };
export const SNAKES: Record<number, number> = { 27: 5, 40: 18, 54: 31, 66: 45, 89: 53, 99: 77 };
export function ladderCell(square: number): [number, number] {
  const row = Math.floor((square - 1) / 10);
  const offset = (square - 1) % 10;
  return [9 - row, row % 2 === 0 ? offset : 9 - offset];
}
export function ladderMove(position: number, dice: number) {
  const landing = position + dice;
  if (landing > 100) return { landing: position, destination: position, kind: "overshoot" as const };
  return { landing, destination: LADDERS[landing] ?? SNAKES[landing] ?? landing,
    kind: LADDERS[landing] ? "ladder" as const : SNAKES[landing] ? "snake" as const : "step" as const };
}