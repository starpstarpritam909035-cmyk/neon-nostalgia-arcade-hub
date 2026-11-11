import { useEffect, useMemo, useRef, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { BotToggle, Btn } from "@/components/ui-kit";
import { type ChessBoard, type ChessColor, apply as applyMove, GLYPH, hasMoves, initBoard, inCheck, legal } from "@/lib/chess-rules";
import { chessBotMove } from "@/lib/bots";
import { cn } from "@/lib/utils";

interface S {
  b: ChessBoard;
  turn: ChessColor;
  capW: string[];
  capB: string[];
  last: [number, number] | null;
}

export default function Chess({ initial, onSave, onGameOver, bot = false, onBot }: GameProps<S>) {
  const [s, setS] = useState<S>(initial ?? { b: initBoard(), turn: "w", capW: [], capB: [], last: null });
  const [sel, setSel] = useState<number | null>(null);
  const [started, setStarted] = useState(!!initial);
  const moves = useMemo(() => (sel !== null ? legal(s.b, sel) : []), [s.b, sel]);
  const check = inCheck(s.b, s.turn);
  const ended = useRef(false);

  useEffect(() => onSave(s), [s, onSave]);

  function commit(i: number, j: number) {
    if (ended.current) return;
    const cap = s.b[j];
    const nb = legal(s.b, i).includes(j) ? applyMove(s.b, i, j) : s.b;
    if (nb === s.b) return;
    const next: ChessColor = s.turn === "w" ? "b" : "w";
    const ns: S = {
      b: nb,
      turn: next,
      capW: cap && s.turn === "w" ? [...s.capW, cap] : s.capW,
      capB: cap && s.turn === "b" ? [...s.capB, cap] : s.capB,
      last: [i, j],
    };
    setS(ns);
    setSel(null);
    if (cap) sfx.capture();
    else sfx.move();
    if (!hasMoves(nb, next)) {
      ended.current = true;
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
  }

  // The computer takes the black seat a beat after white's move lands.
  useEffect(() => {
    if (!bot || !started || s.turn !== "b" || ended.current) return;
    const id = setTimeout(() => {
      const m = chessBotMove(s.b, "b");
      if (m) commit(m[0], m[1]);
    }, 650);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, bot, started]);

  function tap(i: number) {
    if (!started) return;
    if (bot && s.turn === "b") return;
    if (sel !== null && moves.includes(i)) {
      commit(sel, i);
      return;
    }
    if (s.b[i]?.[0] === s.turn) {
      sfx.click();
      setSel(i);
    } else setSel(null);
  }

  if (!started)
    return (
      <div className="flex flex-col items-center gap-4 px-6 pt-10">
        <p className="font-bold">Two players, one board</p>
        <BotToggle bot={bot} onBot={onBot} className="w-56" />
        <Btn className="w-56" onClick={() => setStarted(true)}>Start Match</Btn>
      </div>
    );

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
        {s.turn === "w" ? "⚪ White" : bot ? "🤖 Black" : "⚫ Black"} to move {check && <span className="text-destructive"> — CHECK!</span>}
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
