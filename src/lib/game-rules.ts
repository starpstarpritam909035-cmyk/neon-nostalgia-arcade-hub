export const LUDO_PLAYERS = [0, 1, 2, 3] as const;
export function canRollLudo(player: number, turn: number, rolled: boolean, busy: boolean, players: number[]) {
  return players.includes(player) && player === turn && !rolled && !busy;
}
export function canMoveLudo(position: number, dice: number) {
  return position < 0 ? dice === 6 : position < 56 && position + dice <= 56;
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