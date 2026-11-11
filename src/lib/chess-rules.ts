/**
 * Pure chess rules shared by the board component and the computer opponent, so
 * the bot can generate and grade moves exactly the way the UI validates them.
 */
export type ChessColor = "w" | "b";
export type ChessBoard = (string | null)[];

const BACK = ["R", "N", "B", "Q", "K", "B", "N", "R"];

export function initBoard(): ChessBoard {
  const b: ChessBoard = Array(64).fill(null);
  for (let c = 0; c < 8; c++) {
    b[c] = "b" + BACK[c];
    b[8 + c] = "bP";
    b[48 + c] = "wP";
    b[56 + c] = "w" + BACK[c];
  }
  return b;
}

export const GLYPH: Record<string, string> = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };

/** Rough material value used by the bot's tactical evaluation. */
export const pieceValue = (p: string | null) => (p ? ({ P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 } as Record<string, number>)[p[1]] ?? 0 : 0);

/** Moves for the piece on `i`, ignoring whether the king would be left in check. */
export function pseudo(b: ChessBoard, i: number): number[] {
  const p = b[i];
  if (!p) return [];
  const col = p[0];
  const t = p[1];
  const r = i >> 3;
  const c = i & 7;
  const out: number[] = [];
  const add = (rr: number, cc: number) => {
    if (rr < 0 || rr > 7 || cc < 0 || cc > 7) return false;
    const j = rr * 8 + cc;
    const q = b[j];
    if (!q) {
      out.push(j);
      return true;
    }
    if (q[0] !== col) out.push(j);
    return false;
  };
  if (t === "P") {
    const d = col === "w" ? -1 : 1;
    const rr = r + d;
    if (rr >= 0 && rr < 8 && !b[rr * 8 + c]) {
      out.push(rr * 8 + c);
      const sr = col === "w" ? 6 : 1;
      if (r === sr && !b[(r + 2 * d) * 8 + c]) out.push((r + 2 * d) * 8 + c);
    }
    for (const dc of [-1, 1]) {
      const cc = c + dc;
      if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        const q = b[rr * 8 + cc];
        if (q && q[0] !== col) out.push(rr * 8 + cc);
      }
    }
  } else if (t === "N") {
    for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) add(r + dr, c + dc);
  } else if (t === "K") {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(r + dr, c + dc);
  } else {
    const dirs: number[][] = [];
    if (t !== "R") dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
    if (t !== "B") dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    for (const [dr, dc] of dirs) {
      let k = 1;
      while (add(r + dr * k, c + dc * k)) k++;
    }
  }
  return out;
}

/** Move the piece on `i` to `j`, promoting a pawn that reaches the far rank. */
export function apply(b: ChessBoard, i: number, j: number): ChessBoard {
  const nb = [...b];
  let p = nb[i]!;
  if (p[1] === "P" && (j < 8 || j >= 56)) p = p[0] + "Q";
  nb[j] = p;
  nb[i] = null;
  return nb;
}

export function inCheck(b: ChessBoard, col: ChessColor) {
  const k = b.indexOf(col + "K");
  for (let i = 0; i < 64; i++) if (b[i] && b[i]![0] !== col && pseudo(b, i).includes(k)) return true;
  return false;
}

export function legal(b: ChessBoard, i: number) {
  const col = b[i]![0] as ChessColor;
  return pseudo(b, i).filter((j) => !inCheck(apply(b, i, j), col));
}

export function hasMoves(b: ChessBoard, col: ChessColor) {
  for (let i = 0; i < 64; i++) if (b[i]?.[0] === col && legal(b, i).length) return true;
  return false;
}

/** Squares the opponent can currently strike — used to spot hanging pieces. */
export function attacked(b: ChessBoard, sq: number, by: ChessColor) {
  for (let i = 0; i < 64; i++) if (b[i] && b[i]![0] === by && pseudo(b, i).includes(sq)) return true;
  return false;
}

/** How much a square leans toward the four centre cells: basic board control. */
export function centerWeight(i: number) {
  const r = i >> 3;
  const c = i & 7;
  return 3.5 - Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5));
}
