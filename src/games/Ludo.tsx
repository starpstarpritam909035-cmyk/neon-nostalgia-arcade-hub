import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { Btn, StarLogo } from "@/components/ui-kit";
import { Dice } from "@/components/Dice";
import { canMoveLudo, canRollLudo } from "@/lib/game-rules";
import { cn } from "@/lib/utils";

const TRACK: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0], [6, 0],
];
const START = [0, 13, 26, 39];
const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
const STRETCH: [number, number][][] = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
];
const QUAD: [number, number][] = [[0, 0], [0, 9], [9, 9], [9, 0]];
const CENTER: [number, number][] = [[7, 6.2], [6.2, 7], [7, 7.8], [7.8, 7]];
const COLORS = ["bg-p1", "bg-p2", "bg-p3", "bg-p4"];
const TEXT = ["text-p1", "text-p2", "text-p3", "text-p4"];
const NAMES = ["Red", "Green", "Yellow", "Blue"];
const SLOTS: [number, number][] = [[1.5, 1.5], [1.5, 4.5], [4.5, 1.5], [4.5, 4.5]];
const DICE_POS: [number, number][] = [[0.05, 0.05], [0.05, 13.95], [13.95, 13.95], [13.95, 0.05]];

interface S {
  players: number[];
  tokens: number[][];
  turn: number;
  dice: number;
  rolled: boolean;
  winners: number[];
}

function cellOf(pl: number, t: number, p: number): [number, number] {
  if (p < 0) {
    const [qr, qc] = QUAD[pl];
    const [sr, sc] = SLOTS[t];
    return [qr + sr - 0.5, qc + sc - 0.5];
  }
  if (p <= 50) return TRACK[(START[pl] + p) % 52];
  if (p <= 55) return STRETCH[pl][p - 51];
  return CENTER[pl];
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Ludo({ initial, onSave, onGameOver }: GameProps<S>) {
  const [s, setS] = useState<S | null>(initial ?? null);
  const [rolling, setRolling] = useState(false);
  const [faces, setFaces] = useState([1, 1, 1, 1]);
  const busy = useRef(false);
  const ref = useRef(s);
  ref.current = s;

  useEffect(() => {
    if (s) onSave(s);
  }, [s, onSave]);

  if (!s)
    return (
      <div className="flex flex-col items-center gap-4 px-6 pt-10">
        <StarLogo className="h-20 w-20 text-secondary animate-bob" />
        <p className="text-center font-bold">Pass & Play — how many players?</p>
        {[2, 3, 4].map((n) => (
          <Btn
            key={n}
            className="w-48"
            onClick={() =>
              setS({
                players: n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3],
                tokens: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]),
                turn: 0,
                dice: 1,
                rolled: false,
                winners: [],
              })
            }
          >
            {n} Players
          </Btn>
        ))}
      </div>
    );

  const cur = s.turn;
  const movable = (st: S, d: number) =>
    st.tokens[st.turn].map((p, i) => (canMoveLudo(p, d) ? i : -1)).filter((i) => i >= 0);

  function nextTurn(st: S): S {
    const idx = st.players.indexOf(st.turn);
    for (let k = 1; k <= st.players.length; k++) {
      const n = st.players[(idx + k) % st.players.length];
      if (!st.winners.includes(n)) return { ...st, turn: n, rolled: false };
    }
    return st;
  }

  async function roll(player: number) {
    if (!s || !canRollLudo(player, s.turn, s.rolled, busy.current, s.players)) return;
    busy.current = true;
    setRolling(true);
    sfx.dice();
    for (let i = 0; i < 8; i++) {
      setFaces((f) => f.map((v, i) => (i === player ? 1 + Math.floor(Math.random() * 6) : v)));
      await sleep(70);
    }
    const d = 1 + Math.floor(Math.random() * 6);
    setFaces((f) => f.map((v, i) => (i === player ? d : v)));
    setRolling(false);
    const st = { ...s, dice: d, rolled: true };
    setS(st);
    const m = movable(st, d);
    if (m.length === 0) {
      await sleep(900);
      setS(nextTurn(st));
    } else if (m.length === 1 || new Set(m.map((i) => st.tokens[cur][i])).size === 1) {
      await sleep(350);
      busy.current = false;
      await move(m[0], st);
      return;
    }
    busy.current = false;
  }

  async function move(t: number, base?: S) {
    const st0 = base ?? ref.current!;
    if (busy.current || !st0.rolled || !movable(st0, st0.dice).includes(t)) return;
    busy.current = true;
    const pl = st0.turn;
    let p = st0.tokens[pl][t];
    const target = p < 0 ? 0 : p + st0.dice;
    let st = st0;
    while (p < target) {
      p = p < 0 ? 0 : p + 1;
      const tokens = st.tokens.map((r) => [...r]);
      tokens[pl][t] = p;
      st = { ...st, tokens };
      setS(st);
      sfx.move();
      await sleep(160);
    }
    let bonus = st0.dice === 6 || p === 56;
    if (p <= 50) {
      const abs = (START[pl] + p) % 52;
      if (!SAFE.includes(abs)) {
        const tokens = st.tokens.map((r) => [...r]);
        let hit = false;
        for (const o of st.players)
          if (o !== pl)
            tokens[o] = tokens[o].map((q) => {
              if (q >= 0 && q <= 50 && (START[o] + q) % 52 === abs) {
                hit = true;
                return -1;
              }
              return q;
            });
        if (hit) {
          sfx.capture();
          bonus = true;
          st = { ...st, tokens };
        }
      }
    }
    if (st.tokens[pl].every((q) => q === 56) && !st.winners.includes(pl)) {
      st = { ...st, winners: [...st.winners, pl] };
      sfx.win();
      if (st.winners.length >= st.players.length - 1) {
        setS(st);
        busy.current = false;
        await sleep(800);
        onGameOver({ won: st.winners[0] === 0, score: 100, message: `${NAMES[st.winners[0]]} wins the race!` });
        return;
      }
      bonus = false;
    }
    st = bonus ? { ...st, rolled: false } : nextTurn(st);
    setS(st);
    busy.current = false;
  }

  const canMove = s.rolled ? movable(s, s.dice) : [];
  const pct = (n: number) => `${(n / 15) * 100}%`;

  // group tokens by cell for offsetting
  const placed: { pl: number; t: number; r: number; c: number; off: number }[] = [];
  const count: Record<string, number> = {};
  for (const pl of s.players)
    s.tokens[pl].forEach((p, t) => {
      const [r, c] = cellOf(pl, t, p);
      const key = `${r},${c}`;
      const off = count[key] ?? 0;
      count[key] = off + 1;
      placed.push({ pl, t, r, c, off });
    });

  return (
    <div className="game-stage">
      <div className="panel flex w-full max-w-[var(--board-size)] items-center justify-between px-3 py-2">
        <span className={cn("font-bold", TEXT[cur])}>● {NAMES[cur]}'s turn</span>
        <span className="text-xs text-muted-foreground">{s.rolled ? (canMove.length ? "Tap a token" : "No moves") : "Roll your home dice"}</span>
      </div>
      <div className="game-board relative overflow-hidden rounded-lg border-4 border-border bg-board glow">
        {/* track cells */}
        {TRACK.map(([r, c], i) => (
          <div
            key={i}
            className={cn(
              "absolute border border-board-line/40",
              START.includes(i) && COLORS[START.indexOf(i)],
            )}
            style={{ top: pct(r), left: pct(c), width: pct(1), height: pct(1) }}
          >
            {SAFE.includes(i) && !START.includes(i) && <StarLogo className="h-full w-full p-0.5 text-board-line/40" />}
          </div>
        ))}
        {STRETCH.map((cells, pl) =>
          cells.map(([r, c], k) => (
            <div key={`${pl}-${k}`} className={cn("absolute border border-board-line/40", COLORS[pl])} style={{ top: pct(r), left: pct(c), width: pct(1), height: pct(1) }} />
          )),
        )}
        {/* homes */}
        {QUAD.map(([r, c], pl) => (
          <div key={pl} className={cn("absolute p-[3%]", COLORS[pl])} style={{ top: pct(r), left: pct(c), width: pct(6), height: pct(6) }}>
            <div className="relative h-full w-full rounded-md bg-board">
              <div className={cn("absolute left-1/2 top-1/2 h-[42%] w-[42%] -translate-x-1/2 -translate-y-1/2", TEXT[pl])}>
                <StarLogo className="h-full w-full drop-shadow" />
              </div>
            </div>
          </div>
        ))}
        {/* center */}
        <div
          className="absolute"
          style={{
            top: pct(6),
            left: pct(6),
            width: pct(3),
            height: pct(3),
            background: "conic-gradient(from -45deg, var(--p2) 0 90deg, var(--p3) 90deg 180deg, var(--p4) 180deg 270deg, var(--p1) 270deg 360deg)",
          }}
        />
        {/* tokens */}
        {[0, 1, 2, 3].map((pl) => {
          const active = canRollLudo(pl, cur, s.rolled, rolling, s.players);
          const [r, c] = DICE_POS[pl];
          return (
            <div key={`die-${pl}`} className="absolute z-30" style={{ top: pct(r), left: pct(c), width: pct(1.0), height: pct(1.0), transform: `translate(${c > 7 ? "-100%" : "0"}, ${r > 7 ? "-100%" : "0"})` }}>
              <Dice value={faces[pl]} rolling={rolling && pl === cur} disabled={!active} label={`Roll ${NAMES[pl]} dice`} onRoll={() => void roll(pl)}
                className={cn("h-full w-full p-0.5", active && "ring-4 ring-secondary animate-bob", !s.players.includes(pl) && "opacity-25")} />
            </div>
          );
        })}
        {placed.map(({ pl, t, r, c, off }) => {
          const can = pl === cur && canMove.includes(t);
          return (
            <button
              key={`${pl}-${t}`}
              onClick={() => void move(t)}
              disabled={!can}
              className={cn(
                "absolute z-10 flex items-center justify-center rounded-full border-2 border-board-line transition-all duration-150",
                COLORS[pl],
                can && "z-20 animate-bob ring-4 ring-secondary",
              )}
              style={{
                top: `calc(${pct(r + 0.12)} - ${off * 3}px)`,
                left: `calc(${pct(c + 0.12)} + ${off * 3}px)`,
                width: pct(0.76),
                height: pct(0.76),
              }}
            >
              <span className="h-1/3 w-1/3 rounded-full bg-board/70" />
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Roll the dice beside your home · 6 or capture = bonus roll · ★ = safe</p>
    </div>
  );
}
