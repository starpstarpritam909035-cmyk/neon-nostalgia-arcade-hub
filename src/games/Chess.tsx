import { useEffect, useMemo, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { cn } from "@/lib/utils";

type B = (string | null)[];
interface S {
  b: B;
  turn: "w" | "b";
  capW: string[];
  capB: string[];
  last: [number, number] | null;
}

const BACK = ["R", "N", "B", "Q", "K", "B", "N", "R"];
function initBoard(): B {
  const b: B = Array(64).fill(null);
  for (let c = 0; c < 8; c++) {
    b[c] = "b" + BACK[c];
    b[8 + c] = "bP";
    b[48 + c] = "wP";
    b[56 + c] = "w" + BACK[c];
  }
  return b;
}
const GLYPH: Record<string, string> = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };

function pseudo(b: B, i: number): number[] {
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
function apply(b: B, i: number, j: number): B {
  const nb = [...b];
  let p = nb[i]!;
  if (p[1] === "P" && (j < 8 || j >= 56)) p = p[0] + "Q";
  nb[j] = p;
  nb[i] = null;
  return nb;
}
function inCheck(b: B, col: string) {
  const k = b.indexOf(col + "K");
  for (let i = 0; i < 64; i++) if (b[i] && b[i]![0] !== col && pseudo(b, i).includes(k)) return true;
  return false;
}
function legal(b: B, i: number) {
  const col = b[i]![0];
  return pseudo(b, i).filter((j) => !inCheck(apply(b, i, j), col));
}
function hasMoves(b: B, col: string) {
  for (let i = 0; i < 64; i++) if (b[i]?.[0] === col && legal(b, i).length) return true;
  return false;
}

export default function Chess({ initial, onSave, onGameOver }: GameProps<S>) {
  const [s, setS] = useState<S>(initial ?? { b: initBoard(), turn: "w", capW: [], capB: [], last: null });
  const [sel, setSel] = useState<number | null>(null);
  const moves = useMemo(() => (sel !== null ? legal(s.b, sel) : []), [s.b, sel]);
  const check = inCheck(s.b, s.turn);

  useEffect(() => onSave(s), [s, onSave]);

  function tap(i: number) {
    if (sel !== null && moves.includes(i)) {
      const cap = s.b[i];
      const nb = apply(s.b, sel, i);
      const next = s.turn === "w" ? "b" : "w";
      const ns: S = {
        b: nb,
        turn: next,
        capW: cap && s.turn === "w" ? [...s.capW, cap] : s.capW,
        capB: cap && s.turn === "b" ? [...s.capB, cap] : s.capB,
        last: [sel, i],
      };
      setS(ns);
      setSel(null);
      if (cap) sfx.capture();
      else sfx.move();
      if (!hasMoves(nb, next)) {
        const mate = inCheck(nb, next);
        setTimeout(() => {
          if (mate) sfx.win();
          else sfx.fail();
          onGameOver({
            won: mate && s.turn === "w",
            score: ns.capW.length * 10,
            message: mate ? `Checkmate! ${s.turn === "w" ? "White" : "Black"} wins` : "Stalemate — it's a draw",
          });
        }, 900);
      }
      return;
    }
    if (s.b[i]?.[0] === s.turn) {
      sfx.click();
      setSel(i);
    } else setSel(null);
  }

  const capRow = (arr: string[]) => (
    <div className="flex min-h-6 flex-wrap gap-0.5 text-lg">
      {arr.map((p, k) => (
        <span key={k} className={p[0] === "w" ? "text-piece-light" : "text-piece-dark"} style={{ textShadow: "0 0 2px var(--board-line)" }}>
          {GLYPH[p[1]]}
        </span>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-3 px-3">
      <div className="panel w-full px-3 py-2 text-center text-sm font-bold">
        {s.turn === "w" ? "⚪ White" : "⚫ Black"} to move {check && <span className="text-destructive"> — CHECK!</span>}
      </div>
      <div className="w-full">{capRow(s.capB)}</div>
      <div className="raised-board grid aspect-square w-full max-w-md grid-cols-8 overflow-hidden rounded-lg border-4 border-border glow">
        {s.b.map((p, i) => {
          const dark = ((i >> 3) + (i & 7)) % 2 === 1;
          const isMove = moves.includes(i);
          const isLast = s.last?.includes(i);
          const kingCheck = check && p === s.turn + "K";
          return (
            <button
              key={i}
              onClick={() => tap(i)}
              className={cn(
                "relative flex items-center justify-center text-[8.5vw] leading-none sm:text-4xl",
                dark ? "bg-sq-dark" : "bg-sq-light",
                sel === i && "ring-4 ring-inset ring-secondary",
                isLast && "after:absolute after:inset-0 after:bg-secondary/25",
                kingCheck && "bg-destructive",
              )}
            >
              {p && (
                <span
                  className={cn("chess-piece relative z-10", p[0] === "w" ? "text-piece-light" : "text-piece-dark")}
                  style={{ textShadow: p[0] === "w" ? "0 0 2px var(--piece-dark), 0 1px 1px var(--piece-dark)" : "0 0 2px var(--piece-light)" }}
                >
                  {GLYPH[p[1]]}
                </span>
              )}
              {isMove && (
                <span className={cn("absolute z-20 rounded-full bg-accent/70", p ? "inset-1 bg-transparent ring-4 ring-accent/80" : "h-1/4 w-1/4")} />
              )}
            </button>
          );
        })}
      </div>
      <div className="w-full">{capRow(s.capW)}</div>
    </div>
  );
}
