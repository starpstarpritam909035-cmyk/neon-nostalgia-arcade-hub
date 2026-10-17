import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";

const S = 360;
const M = 18; // inner margin (cushion)
const PR = 15; // pocket radius
const CR = 9;
const SR = 12;
const POCKETS = [
  [M + PR - 4, M + PR - 4],
  [S - M - PR + 4, M + PR - 4],
  [M + PR - 4, S - M - PR + 4],
  [S - M - PR + 4, S - M - PR + 4],
];
type Kind = "w" | "b" | "q";
interface Coin {
  x: number;
  y: number;
  k: Kind;
}
interface Body extends Coin {
  vx: number;
  vy: number;
  r: number;
  m: number;
  striker?: boolean;
}
interface St {
  coins: Coin[];
  score: [number, number];
  turn: 0 | 1;
}

function rack(): Coin[] {
  const c: Coin[] = [{ x: S / 2, y: S / 2, k: "q" }];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    c.push({ x: S / 2 + Math.cos(a) * CR * 2.1, y: S / 2 + Math.sin(a) * CR * 2.1, k: i % 2 ? "w" : "b" });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    c.push({ x: S / 2 + Math.cos(a) * CR * 4.1, y: S / 2 + Math.sin(a) * CR * 4.1, k: i % 2 ? "b" : "w" });
  }
  return c;
}
const baseY = (t: number) => (t === 0 ? S - 62 : 62);

export default function Carrom({ initial, onSave, onGameOver }: GameProps<St>) {
  const [st, setSt] = useState<St>(initial ?? { coins: rack(), score: [0, 0], turn: 0 });
  const [sx, setSx] = useState(S / 2);
  const [msg, setMsg] = useState("Drag back from the striker & release");
  const cv = useRef<HTMLCanvasElement>(null);
  const bodies = useRef<Body[]>([]);
  const moving = useRef(false);
  const aim = useRef<{ x: number; y: number } | null>(null);
  const pocketed = useRef<Kind[]>([]);
  const strikerIn = useRef(false);
  const stRef = useRef(st);
  stRef.current = st;

  useEffect(() => onSave(st), [st, onSave]);

  const striker = (): Body => ({ x: sx, y: baseY(st.turn), vx: 0, vy: 0, r: SR, m: 2.2, k: "w", striker: true });

  function syncBodies() {
    bodies.current = [...st.coins.map((c) => ({ ...c, vx: 0, vy: 0, r: CR, m: 1 })), striker()];
  }
  useEffect(() => {
    if (!moving.current) syncBodies();
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st, sx]);

  function draw() {
    const c = cv.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    const cs = getComputedStyle(document.documentElement);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    g.clearRect(0, 0, S, S);
    g.fillStyle = v("--board-line");
    g.fillRect(0, 0, S, S);
    g.fillStyle = v("--board");
    g.fillRect(M, M, S - 2 * M, S - 2 * M);
    g.strokeStyle = v("--board-line");
    g.lineWidth = 1.5;
    for (const y of [baseY(0), baseY(1)]) {
      g.strokeRect(70, y - SR, S - 140, SR * 2);
    }
    for (const x of [baseY(1), baseY(0)]) g.strokeRect(x - SR, 70, SR * 2, S - 140);
    g.beginPath();
    g.arc(S / 2, S / 2, 52, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(S / 2, S / 2, 12, 0, Math.PI * 2);
    g.strokeStyle = v("--primary");
    g.stroke();
    g.fillStyle = v("--suit-black");
    for (const [x, y] of POCKETS) {
      g.beginPath();
      g.arc(x, y, PR, 0, Math.PI * 2);
      g.fill();
    }
    for (const b of bodies.current) {
      g.beginPath();
      g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      g.fillStyle = b.striker ? v("--accent") : b.k === "q" ? v("--suit-red") : b.k === "w" ? v("--card-face") : v("--suit-black");
      g.fill();
      g.strokeStyle = v("--board-line");
      g.lineWidth = 1;
      g.stroke();
      g.beginPath();
      g.arc(b.x, b.y, b.r * 0.55, 0, Math.PI * 2);
      g.strokeStyle = b.k === "b" && !b.striker ? v("--muted-foreground") : v("--board-line");
      g.stroke();
    }
    const s = bodies.current.find((b) => b.striker);
    if (aim.current && s) {
      const dx = s.x - aim.current.x;
      const dy = s.y - aim.current.y;
      g.setLineDash([5, 5]);
      g.strokeStyle = v("--primary");
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(s.x, s.y);
      g.lineTo(s.x + dx * 1.5, s.y + dy * 1.5);
      g.stroke();
      g.setLineDash([]);
    }
  }

  function shoot(vx: number, vy: number) {
    const s = bodies.current.find((b) => b.striker)!;
    s.vx = vx;
    s.vy = vy;
    moving.current = true;
    pocketed.current = [];
    strikerIn.current = false;
    sfx.coin();
    const loop = () => {
      for (let sub = 0; sub < 4; sub++) physics();
      draw();
      const any = bodies.current.some((b) => Math.hypot(b.vx, b.vy) > 0.02);
      if (any) requestAnimationFrame(loop);
      else settle();
    };
    requestAnimationFrame(loop);
  }

  function physics() {
    const bs = bodies.current;
    for (const b of bs) {
      b.x += b.vx / 4;
      b.y += b.vy / 4;
      b.vx *= 0.9965;
      b.vy *= 0.9965;
      if (Math.hypot(b.vx, b.vy) < 0.04) b.vx = b.vy = 0;
      if (b.x < M + b.r) { b.x = M + b.r; b.vx = Math.abs(b.vx) * 0.8; }
      if (b.x > S - M - b.r) { b.x = S - M - b.r; b.vx = -Math.abs(b.vx) * 0.8; }
      if (b.y < M + b.r) { b.y = M + b.r; b.vy = Math.abs(b.vy) * 0.8; }
      if (b.y > S - M - b.r) { b.y = S - M - b.r; b.vy = -Math.abs(b.vy) * 0.8; }
    }
    for (let i = 0; i < bs.length; i++)
      for (let j = i + 1; j < bs.length; j++) {
        const a = bs[i];
        const b = bs[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.r + b.r;
        if (d > 0 && d < min) {
          const nx = dx / d;
          const ny = dy / d;
          const ov = (min - d) / 2;
          a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) {
            const imp = (2 * rel) / (a.m + b.m) * 0.95;
            a.vx -= imp * b.m * nx; a.vy -= imp * b.m * ny;
            b.vx += imp * a.m * nx; b.vy += imp * a.m * ny;
            if (rel > 0.5) sfx.move();
          }
        }
      }
    bodies.current = bs.filter((b) => {
      const inP = POCKETS.some(([x, y]) => Math.hypot(b.x - x, b.y - y) < PR - 2);
      if (inP) {
        sfx.coin();
        if (b.striker) strikerIn.current = true;
        else pocketed.current.push(b.k);
      }
      return !inP;
    });
  }

  function settle() {
    moving.current = false;
    const cur = stRef.current;
    const me = cur.turn;
    const mine: Kind = me === 0 ? "w" : "b";
    const score: [number, number] = [...cur.score];
    let keep = false;
    for (const k of pocketed.current) {
      if (k === "q") { score[me] += 3; keep = true; }
      else if (k === mine) { score[me] += 1; keep = true; }
      else score[1 - me] += 1;
    }
    let m = "";
    if (strikerIn.current) {
      score[me] = Math.max(0, score[me] - 1);
      keep = false;
      m = "Foul! Striker pocketed (-1). ";
      sfx.fail();
    }
    const coins = bodies.current.filter((b) => !b.striker).map(({ x, y, k }) => ({ x, y, k }));
    const turn = (keep ? me : 1 - me) as 0 | 1;
    setMsg(m + (keep ? "Nice pocket! Shoot again." : `Player ${turn + 1}'s turn`));
    const next = { coins, score, turn };
    setSt(next);
    setSx(S / 2);
    if (!coins.some((c) => c.k === "w") || !coins.some((c) => c.k === "b")) {
      const w = score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
      if (w === 0) sfx.win();
      else sfx.fail();
      setTimeout(
        () => onGameOver({ won: w === 0, score: score[0], message: w < 0 ? `Draw ${score[0]}–${score[1]}` : `Player ${w + 1} wins ${score[0]}–${score[1]}` }),
        700,
      );
    }
  }

  const pt = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * S, y: ((e.clientY - r.top) / r.height) * S };
  };

  return (
    <div className="flex flex-col items-center gap-3 px-3">
      <div className="panel grid w-full grid-cols-2 gap-2 px-3 py-2 text-sm font-bold">
        <span className={st.turn === 0 ? "text-secondary" : "text-muted-foreground"}>P1 ⚪ {st.score[0]}</span>
        <span className={"text-right " + (st.turn === 1 ? "text-secondary" : "text-muted-foreground")}>⚫ P2 {st.score[1]}</span>
      </div>
      <canvas
        ref={cv}
        width={S}
        height={S}
        className="aspect-square w-full max-w-md touch-none rounded-lg glow"
        onPointerDown={(e) => {
          if (moving.current) return;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          aim.current = pt(e);
          draw();
        }}
        onPointerMove={(e) => {
          if (!aim.current) return;
          aim.current = pt(e);
          draw();
        }}
        onPointerUp={() => {
          const a = aim.current;
          aim.current = null;
          if (!a || moving.current) return draw();
          const s = bodies.current.find((b) => b.striker);
          if (!s) return;
          const dx = s.x - a.x;
          const dy = s.y - a.y;
          const len = Math.hypot(dx, dy);
          if (len < 12) return draw();
          const pow = (Math.min(len, 130) / 130) * 14;
          shoot((dx / len) * pow, (dy / len) * pow);
        }}
      />
      <input
        type="range"
        min={80}
        max={S - 80}
        value={sx}
        onChange={(e) => !moving.current && setSx(+e.target.value)}
        className="w-full max-w-md accent-primary"
        aria-label="Striker position"
      />
      <p className="text-center text-xs text-muted-foreground">{msg} · P1 plays ⚪, P2 plays ⚫, Queen = 3</p>
    </div>
  );
}
