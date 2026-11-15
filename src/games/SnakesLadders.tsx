import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { BotToggle, Btn } from "@/components/ui-kit";
import { Dice } from "@/components/Dice";
import { LADDERS, SNAKES, ladderCell, ladderMove } from "@/lib/game-rules";
import { cn } from "@/lib/utils";

interface S {
  players: number;
  pos: number[];
  turn: number;
  dice: number;
}
const COLORS = ["bg-p1", "bg-p2", "bg-p3", "bg-p4"];
const NAMES = ["Red", "Green", "Yellow", "Blue"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const center = (n: number) => {
  const [r, c] = ladderCell(n);
  return [c * 10 + 5, r * 10 + 5];
};

export default function SnakesLadders({ initial, onSave, onGameOver, bot = false, onBot }: GameProps<S>) {
  const [s, setS] = useState<S | null>(initial ?? null);
  const [rolling, setRolling] = useState(false);
  const busy = useRef(false);
  const seat = (i: number) => (bot && i !== 0 ? `🤖 ${NAMES[i]}` : NAMES[i]);
  useEffect(() => {
    if (s) onSave(s);
  }, [s, onSave]);

  // Computer seats roll the moment the state machine hands them the turn.
  useEffect(() => {
    if (!bot || !s || rolling || s.turn === 0 || busy.current) return;
    const id = setTimeout(() => void roll(), 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, bot, rolling]);

  if (!s)
    return (
      <div className="flex flex-col items-center gap-3 pt-10">
        <p className="font-bold">How many players?</p>
        <BotToggle bot={bot} onBot={onBot} className="w-48" />
        {[2, 3, 4].map((n) => (
          <Btn key={n} className="w-48" onClick={() => setS({ players: n, pos: Array(n).fill(0), turn: 0, dice: 1 })}>
            {n} Players
          </Btn>
        ))}
      </div>
    );

  async function roll() {
    if (!s || busy.current) return;
    busy.current = true;
    setRolling(true);
    sfx.dice();
    await sleep(520);
    const d = 1 + Math.floor(Math.random() * 6);
    setRolling(false);
    const m = ladderMove(s.pos[s.turn], d);
    let pos = [...s.pos];
    for (let p = s.pos[s.turn] + 1; p <= m.landing && m.kind !== "overshoot"; p++) {
      pos = [...pos];
      pos[s.turn] = p;
      setS({ ...s, dice: d, pos });
      sfx.move();
      await sleep(140);
    }
    if (m.kind === "ladder") sfx.win();
    if (m.kind === "snake") sfx.capture();
    pos = [...pos];
    pos[s.turn] = m.destination;
    if (m.destination === 100) {
      setS({ ...s, dice: d, pos });
      busy.current = false;
      await sleep(600);
      onGameOver({ won: s.turn === 0, score: 100, message: `${seat(s.turn)} reached 100!` });
      return;
    }
    setS({ ...s, dice: d, pos, turn: d === 6 ? s.turn : (s.turn + 1) % s.players });
    busy.current = false;
  }

  return (
    <div className="game-stage">
      <div className="panel flex w-full max-w-[var(--board-size)] items-center justify-between px-3 py-2">
        <span className="font-bold">● {seat(s.turn)}'s turn</span>
        <span className="text-xs text-muted-foreground">Exact 100 wins · 6 rolls again</span>
      </div>
      <div className="game-board relative grid grid-cols-10 grid-rows-10 overflow-hidden rounded-lg border-4 border-border bg-board">
        {Array.from({ length: 100 }, (_, i) => {
          const n = 100 - i;
          const [r, c] = ladderCell(n);
          return (
            <div key={n} style={{ gridRow: r + 1, gridColumn: c + 1 }} className={cn("border border-board-line/30 p-1 text-[10px] font-bold text-board-line sm:text-xs", (r + c) % 2 ? "bg-muted/15" : "bg-accent/15")}>
              {n}
            </div>
          );
        })}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden>
          {Object.entries(LADDERS).map(([a, b]) => {
            const [x1, y1] = center(+a), [x2, y2] = center(b);
            return <g key={a} stroke="var(--secondary)" strokeWidth="1.1">
              <line x1={x1 - 1.5} y1={y1} x2={x2 - 1.5} y2={y2} /><line x1={x1 + 1.5} y1={y1} x2={x2 + 1.5} y2={y2} />
              {Array.from({ length: 8 }, (_, i) => { const t = (i + 0.5) / 8; const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; return <line key={i} x1={x - 1.5} y1={y} x2={x + 1.5} y2={y} />; })}
            </g>;
          })}
          {Object.entries(SNAKES).map(([a, b]) => {
            const [x1, y1] = center(+a), [x2, y2] = center(b);
            return <g key={a}><path d={`M${x1} ${y1} Q${(x1 + x2) / 2 + 9} ${(y1 + y2) / 2} ${x2} ${y2}`} fill="none" stroke="var(--primary)" strokeWidth="2.6" strokeLinecap="round" /><ellipse cx={x1} cy={y1} rx="2.3" ry="1.7" fill="var(--primary)" /><circle cx={x1 - 0.8} cy={y1 - 0.3} r="0.35" fill="var(--board)" /><circle cx={x1 + 0.8} cy={y1 - 0.3} r="0.35" fill="var(--board)" /></g>;
          })}
        </svg>
        {s.pos.map((p, i) => {
          if (!p) return null;
          const [x, y] = center(p);
          return <span key={i} className={cn("glass-token absolute z-10 h-[5.5%] w-[5.5%] rounded-full border-2 border-board-line transition-all", COLORS[i])} style={{ left: `${x - 2.75 + (i % 2) * 2}%`, top: `${y - 2.75 + Math.floor(i / 2) * 2}%` }} />;
        })}
      </div>
      <div className="flex items-center gap-4">
        <Dice value={s.dice} rolling={rolling} disabled={rolling} label={`Roll for ${NAMES[s.turn]}`} onRoll={() => void roll()} className="h-20 w-20" />
        <div className="flex gap-2">{s.pos.map((p, i) => <span key={i} className={cn("rounded px-2 py-1 text-xs font-bold text-board-line", COLORS[i])}>{p || "Start"}</span>)}</div>
      </div>
    </div>
  );
}
