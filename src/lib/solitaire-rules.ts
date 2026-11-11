import { type Card, deck, isRed, shuffle, SUITS } from "./cards";

export interface Flipped {
  c: Card;
  up: boolean;
}
export interface SolitaireState {
  stock: Card[];
  waste: Card[];
  found: Card[][];
  tab: Flipped[][];
  moves: number;
  score: number;
}
export type Src = { from: "waste" } | { from: "found"; i: number } | { from: "tab"; i: number; j: number };
export type Dst = { to: "found"; i: number } | { to: "tab"; i: number };
export interface SolitaireMove {
  src: Src;
  dst: Dst;
  /** Heuristic worth: higher is better for the bot and for ordering hints. */
  gain: number;
}

export function deal(): SolitaireState {
  const d = shuffle(deck(false));
  const tab: Flipped[][] = [];
  let k = 0;
  for (let i = 0; i < 7; i++) {
    tab.push([]);
    for (let j = 0; j <= i; j++) tab[i].push({ c: d[k++], up: j === i });
  }
  return { stock: d.slice(k), waste: [], found: [[], [], [], []], tab, moves: 0, score: 0 };
}

export function cardsOf(s: SolitaireState, src: Src): Card[] {
  if (src.from === "waste") return s.waste.length ? [s.waste[s.waste.length - 1]] : [];
  if (src.from === "found") return s.found[src.i].length ? [s.found[src.i][s.found[src.i].length - 1]] : [];
  return s.tab[src.i].slice(src.j).map((t) => t.c);
}

export function canDrop(s: SolitaireState, cards: Card[], d: Dst): boolean {
  const c = cards[0];
  if (!c) return false;
  if (d.to === "found") {
    if (cards.length !== 1) return false;
    const f = s.found[d.i];
    if (!f.length) return c.r === 1 && SUITS.indexOf(c.s) === d.i;
    const top = f[f.length - 1];
    return top.s === c.s && c.r === top.r + 1;
  }
  const col = s.tab[d.i];
  if (!col.length) return c.r === 13;
  const top = col[col.length - 1];
  return top.up && isRed(top.c.s) !== isRed(c.s) && c.r === top.c.r - 1;
}

export function doMove(s: SolitaireState, src: Src, d: Dst): SolitaireState {
  const cards = cardsOf(s, src);
  const n: SolitaireState = { ...s, waste: [...s.waste], found: s.found.map((f) => [...f]), tab: s.tab.map((t) => [...t]), moves: s.moves + 1 };
  if (src.from === "waste") n.waste.pop();
  else if (src.from === "found") n.found[src.i].pop();
  else {
    n.tab[src.i] = n.tab[src.i].slice(0, src.j);
    const col = n.tab[src.i];
    if (col.length && !col[col.length - 1].up) {
      col[col.length - 1] = { ...col[col.length - 1], up: true };
      n.score += 5;
    }
  }
  if (d.to === "found") {
    n.found[d.i].push(cards[0]);
    n.score += 10;
  } else n.tab[d.i].push(...cards.map((c) => ({ c, up: true })));
  return n;
}

/** Every legal transfer, scored so the computer can pick the most useful one. */
export function legalMoves(s: SolitaireState): SolitaireMove[] {
  const out: SolitaireMove[] = [];
  const srcs: Src[] = [{ from: "waste" }, ...[0, 1, 2, 3].map((i) => ({ from: "found" as const, i }))];
  s.tab.forEach((col, i) =>
    col.forEach((t, j) => {
      if (t.up) srcs.push({ from: "tab", i, j });
    }),
  );
  const dsts: Dst[] = [...[0, 1, 2, 3].map((i) => ({ to: "found" as const, i })), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ to: "tab" as const, i }))];
  for (const src of srcs) {
    const cards = cardsOf(s, src);
    if (!cards.length) continue;
    for (const dst of dsts) {
      if (dst.to === "tab" && src.from === "tab" && src.i === dst.i) continue;
      if (!canDrop(s, cards, dst)) continue;
      let gain = dst.to === "found" ? 40 : 8;
      if (dst.to === "tab") {
        const col = s.tab[dst.i];
        if (!col.length) gain = 30; // emptying a column for a king
        if (src.from === "tab") {
          const parent = s.tab[src.i];
          if (src.j > 0 && !parent[src.j - 1].up) gain += 25; // flips a hidden card
          if (src.j === 0 && cards.length === parent.length) gain += 12;
        }
        if (src.from === "waste") gain += 4;
      }
      out.push({ src, dst, gain });
    }
  }
  return out;
}
