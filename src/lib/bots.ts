/**
 * The hub's computer opponents. Every game asks this module for its decision so
 * the "Play vs Computer" routine lives in one place and stays testable: each
 * helper is pure, taking the current state and returning the move to make.
 */
import { canMoveLudo, LUDO_SAFE, ludoAbsCell } from "./game-rules";
import { type CarromCoin, type CarromState, type CoinKind, baselineY, clampToBaseline, POCKETS } from "./carrom-rules";
import { type ChessBoard, type ChessColor, apply, attacked, centerWeight, inCheck, legal, pieceValue, pseudo } from "./chess-rules";
import { type SolitaireMove, type SolitaireState, legalMoves } from "./solitaire-rules";

/**
 * Ludo: roll, then move the token that does the most damage — a capture first,
 * otherwise the piece closest to safety or to home.
 */
export function ludoBotChoice(tokens: number[][], player: number, dice: number, players: number[]): number {
  let best = -1;
  let bestScore = -Infinity;
  tokens[player].forEach((p, i) => {
    if (!canMoveLudo(p, dice)) return;
    const target = p < 0 ? 0 : p + dice;
    let score = target * 1.2;
    if (target === 56) score += 60;
    if (target <= 50) {
      const abs = ludoAbsCell(player, target);
      if (LUDO_SAFE.includes(abs)) score += 18;
      else for (const o of players) {
        if (o === player) continue;
        if (tokens[o].some((q) => q >= 0 && q <= 50 && ludoAbsCell(o, q) === abs)) score += 120;
      }
    }
    if (p < 0) score -= 6;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

/**
 * Chess: grade every legal move on captures, threats, centre control and the
 * safety of the destination, then play the best one.
 */
export function chessBotMove(b: ChessBoard, color: ChessColor): [number, number] | null {
  const foe: ChessColor = color === "w" ? "b" : "w";
  let best: { from: number; to: number; score: number } | null = null;
  for (let i = 0; i < 64; i++) {
    if (b[i]?.[0] !== color) continue;
    for (const j of legal(b, i)) {
      const nb = apply(b, i, j);
      let score = pieceValue(b[j]) * 10; // material taken
      score += (centerWeight(j) - centerWeight(i)) * 1.5; // board control
      if (inCheck(nb, foe)) score += 4; // a direct threat
      if (attacked(nb, j, foe)) score -= pieceValue(b[i]) * 9; // don't hang the piece
      if (b[i]![1] === "K") score -= 2; // keep the king settled early
      let mobility = 0;
      for (let k = 0; k < 64; k++) if (nb[k]?.[0] === color) mobility += pseudo(nb, k).length;
      score += mobility * 0.05;
      score += Math.random() * 0.6;
      if (!best || score > best.score) best = { from: i, to: j, score };
    }
  }
  return best ? [best.from, best.to] : null;
}

/**
 * Carrom: project a line from the striker through one of the player's coins into
 * a corner pocket, park the striker on the baseline behind it and flick.
 */
export function carromBotPlan(st: CarromState): { x: number; y: number; vx: number; vy: number } {
  const own: CoinKind = st.turn === 0 ? "w" : "b";
  const mine = st.coins.filter((c) => c.k === own);
  const pool = mine.length ? mine : st.coins;
  let best: { coin: CarromCoin; x: number; y: number; score: number } | null = null;
  for (const coin of pool) {
    for (const [px, py] of POCKETS) {
      const [x, y] = clampToBaseline(coin.x, baselineY(st.turn), st.turn);
      const a1 = Math.atan2(coin.y - y, coin.x - x);
      const a2 = Math.atan2(py - coin.y, px - coin.x);
      let diff = Math.abs(a2 - a1);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > 1.2) continue; // angle too sharp to pocket from this line
      const score = diff * 45 + Math.hypot(px - coin.x, py - coin.y) * 0.45 + Math.hypot(coin.x - x, coin.y - y) * 0.15 + (coin.k === "q" ? -14 : 0);
      if (!best || score < best.score) best = { coin, x, y, score };
    }
  }
  const target = best ?? {
    coin: pool.reduce((a, c) => (Math.hypot(c.x - 180, c.y - 180) < Math.hypot(a.x - 180, a.y - 180) ? c : a), pool[0]),
    x: 180,
    y: baselineY(st.turn),
    score: 0,
  };
  const dx = target.coin.x - target.x;
  const dy = target.coin.y - target.y;
  const len = Math.hypot(dx, dy) || 1;
  const power = Math.min(14, 7.5 + len / 24);
  return { x: target.x, y: target.y, vx: (dx / len) * power, vy: (dy / len) * power };
}

/** Solitaire: play the most useful legal transfer, otherwise draw from the stock. */
export function solitaireBotStep(s: SolitaireState): SolitaireMove | null {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  return moves.reduce((a, m) => (m.gain > a.gain ? m : a), moves[0]);
}
