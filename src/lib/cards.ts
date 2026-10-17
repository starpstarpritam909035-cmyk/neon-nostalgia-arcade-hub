export type Suit = "S" | "H" | "D" | "C";
export interface Card {
  s: Suit;
  r: number;
}
export const SUITS: Suit[] = ["S", "H", "D", "C"];
export const SUIT_SYM: Record<Suit, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };
export const isRed = (s: Suit) => s === "H" || s === "D";

export function rankLabel(r: number) {
  if (r === 1 || r === 14) return "A";
  if (r === 11) return "J";
  if (r === 12) return "Q";
  if (r === 13) return "K";
  return String(r);
}

/** aceHigh: ranks 2..14 (trick games) else 1..13 */
export function deck(aceHigh: boolean): Card[] {
  const out: Card[] = [];
  for (const s of SUITS) for (let r = aceHigh ? 2 : 1; r <= (aceHigh ? 14 : 13); r++) out.push({ s, r });
  return out;
}
export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
const ORDER: Record<Suit, number> = { C: 0, D: 1, S: 2, H: 3 };
export const sortHand = (h: Card[]) => [...h].sort((a, b) => ORDER[a.s] - ORDER[b.s] || a.r - b.r);
export const same = (a: Card, b: Card) => a.s === b.s && a.r === b.r;

export interface Play {
  p: number;
  c: Card;
}
/** winner of a trick; trump suit optional */
export function trickWinner(trick: Play[], trump?: Suit): number {
  const led = trick[0].c.s;
  let best = trick[0];
  for (const t of trick.slice(1)) {
    const bt = trump && best.c.s === trump;
    const tt = trump && t.c.s === trump;
    if (tt && !bt) best = t;
    else if (t.c.s === best.c.s && t.c.r > best.c.r && (tt || t.c.s === led || bt)) best = t;
  }
  return best.p;
}
