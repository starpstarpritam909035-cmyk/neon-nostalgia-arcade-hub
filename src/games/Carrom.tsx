import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps, ThemeId } from "@/lib/store";
import { Btn } from "@/components/ui-kit";
import { drawCarrom } from "@/lib/carrom-renderer";
import { BLITZ_SECONDS, CARROM_MODES, CARROM_SKINS, STRIKER_DECALS, carromRack, normalizeCarrom, resolveCarromShot, expireCarromTurn, type CarromState, type CarromSkin } from "@/lib/carrom-rules";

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
const baseY = (t: number) => (t === 0 ? S - 62 : 62);

export default function Carrom({ initial, onSave, onGameOver, paused = false }: GameProps<CarromState>) {
  const [st, setSt] = useState<CarromState>(() => normalizeCarrom(initial));
  const [started, setStarted] = useState(!!initial);
  const [theme, setTheme] = useState<ThemeId>("retro");
  const [inMotion, setInMotion] = useState(false);
  const [confirmMode, setConfirmMode] = useState(false);
  const [draftMode, setDraftMode] = useState(st.mode);
  const [draftTarget, setDraftTarget] = useState(st.target);
  const skin = st.followTheme ? (theme === "retro" ? "indian" : theme) : st.skin;
  const sx = st.strikerX;
  const setSx = (x: number) => setSt((s) => ({ ...s, strikerX: x }));
  const [msg, setMsg] = useState("Drag back from the striker & release");
  const cv = useRef<HTMLCanvasElement>(null);
  const bodies = useRef<Body[]>([]);
  const moving = useRef(false);
  const aim = useRef<{ x: number; y: number } | null>(null);
  const pocketed = useRef<Kind[]>([]);
  const strikerIn = useRef(false);
  const raf = useRef<number | null>(null);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ended = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const stRef = useRef(st);
  stRef.current = st;

  useEffect(() => { if (started && !ended.current) onSave(st); }, [st, started, onSave]);
  useEffect(() => {
    const update = () => { setTheme((document.documentElement.dataset.theme ?? "retro") as ThemeId); draw(); };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { observer.disconnect(); if (raf.current !== null) cancelAnimationFrame(raf.current); if (finishTimer.current) clearTimeout(finishTimer.current); };
  }, []);
  useEffect(() => {
    if (!started || paused || confirmMode || st.mode !== "blitz" || inMotion || ended.current) return;
    const timer = setInterval(() => {
      if (document.hidden || pausedRef.current) return;
      setSt((s) => { if (s.remaining <= 1) { aim.current = null; return expireCarromTurn(s); } return { ...s, remaining: s.remaining - 1 }; });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, paused, confirmMode, st.mode, inMotion]);

  const striker = (): Body => ({ x: sx, y: baseY(st.turn), vx: 0, vy: 0, r: SR, m: 2.2, k: "w", striker: true });

  function syncBodies() {
    bodies.current = [...st.coins.map((c) => ({ ...c, vx: 0, vy: 0, r: CR, m: 1 })), striker()];
  }
  useEffect(() => {
    if (!moving.current) syncBodies();
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st, sx, skin]);

  function draw() {
    const c = cv.current;
    if (c) drawCarrom(c, bodies.current, aim.current, stRef.current.decal, c.closest("[data-carrom-skin]")?.getAttribute("data-carrom-skin") ?? "indian");
  }

  function shoot(vx: number, vy: number) {
    const s = bodies.current.find((b) => b.striker);
    if (!s || moving.current || ended.current || !started || pausedRef.current) return;
    s.vx = vx;
    s.vy = vy;
    moving.current = true;
    setInMotion(true);
    pocketed.current = [];
    strikerIn.current = false;
    sfx.coin();
    const loop = () => {
      if (pausedRef.current || document.hidden) { raf.current = requestAnimationFrame(loop); return; }
      for (let sub = 0; sub < 4; sub++) physics();
      draw();
      const any = bodies.current.some((b) => Math.hypot(b.vx, b.vy) > 0.02);
      if (any) raf.current = requestAnimationFrame(loop);
      else settle();
    };
    raf.current = requestAnimationFrame(loop);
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
        sfx.death();
        if (b.striker) strikerIn.current = true;
        else pocketed.current.push(b.k);
      }
      return !inP;
    });
  }

  function settle() {
    moving.current = false;
    const cur = stRef.current;
    setInMotion(false);
    const coins = bodies.current.filter((b) => !b.striker).map(({ x, y, k }) => ({ x, y, k }));
    const result = resolveCarromShot(cur, coins, pocketed.current, strikerIn.current);
    setMsg(cur.mode === "practice" ? "Practice shot complete" : (strikerIn.current ? "Foul! Striker pocketed (-1). " : "") + (result.keep ? "Nice pocket! Shoot again." : `Player ${result.turn + 1}'s turn`));
    setSt({ ...cur, coins: result.rerack ? carromRack() : coins, score: result.score, turn: result.turn, strikerX: 180, remaining: BLITZ_SECONDS });
    if (result.winner !== null) {
      ended.current = true;
      const w = result.winner;
      if (w === 0) sfx.win(); else sfx.fail();
      finishTimer.current = setTimeout(() => onGameOver({ won: w === 0, score: result.score[0], message: w < 0 ? `Draw ${result.score[0]}–${result.score[1]}` : `Player ${w + 1} wins ${result.score[0]}–${result.score[1]}` }), 700);
    }
  }

  const pt = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * S, y: ((e.clientY - r.top) / r.height) * S };
  };

  return (
    <div className="carrom-stage game-stage" data-carrom-skin={skin}>
      <div className="carrom-controls grid w-full max-w-[var(--board-size)] grid-cols-2 gap-3">
        <label className="text-xs font-bold">Board skin
          <select aria-label="Carrom board skin" value={st.followTheme ? "theme" : st.skin} onChange={(e) => setSt((s) => ({ ...s, followTheme: e.target.value === "theme", skin: e.target.value === "theme" ? s.skin : e.target.value as CarromSkin }))} className="mt-1 w-full rounded-md border border-border bg-card p-2 text-foreground">
            <option value="theme">Follow hub theme</option>
            {CARROM_SKINS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold">Striker decal
          <select aria-label="Striker decal" value={st.decal} onChange={(e) => setSt((s) => ({ ...s, decal: e.target.value as CarromState["decal"] }))} className="mt-1 w-full rounded-md border border-border bg-card p-2 text-foreground">
            {STRIKER_DECALS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
      </div>
      <div className="panel flex w-full max-w-[var(--board-size)] items-center justify-between gap-2 px-3 py-2 text-sm font-bold">
        <span className={st.turn === 0 ? "text-secondary" : "text-muted-foreground"}>P1 ○ {st.score[0]}</span>
        <span className="text-xs text-accent">{CARROM_MODES.find((m) => m.id === st.mode)?.name}{st.mode === "points" ? ` · ${st.target} pts` : ""}{st.mode === "blitz" ? ` · ${st.remaining}s` : ""}</span>
        <span className={st.turn === 1 ? "text-secondary" : "text-muted-foreground"}>{st.score[1]} ● P2</span>
      </div>
      <div className="carrom-board-wrap game-board raised-board relative">
        <canvas ref={cv} width={1080} height={1080} aria-label="Carrom board" className="h-full w-full touch-none rounded-lg"
          onPointerDown={(e) => {
            if (moving.current || !started || paused || ended.current) return;
            const p = pt(e), s = bodies.current.find((b) => b.striker);
            if (!s || Math.hypot(p.x - s.x, p.y - s.y) > SR * 2.5) return;
            e.currentTarget.setPointerCapture(e.pointerId); aim.current = p; draw();
          }}
          onPointerMove={(e) => { if (!aim.current) return; aim.current = pt(e); draw(); }}
          onPointerCancel={() => { aim.current = null; draw(); }}
          onPointerUp={() => {
            const a = aim.current; aim.current = null;
            if (!a || moving.current || paused) return draw();
            const s = bodies.current.find((b) => b.striker); if (!s) return;
            const dx = s.x - a.x, dy = s.y - a.y, len = Math.hypot(dx, dy);
            if (len < 12) return draw();
            const pow = Math.min(len, 130) / 130 * 14;
            shoot(dx / len * pow, dy / len * pow);
          }} />
        {skin === "futuristic" && <div className="carrom-pocket-pulses" aria-hidden="true"><span /><span /><span /><span /></div>}
      </div>
      <input type="range" min={80} max={S - 80} value={sx} disabled={inMotion || !started || paused} onChange={(e) => setSx(+e.target.value)} className="w-full max-w-[var(--board-size)] accent-primary" aria-label="Striker position" />
      <div className="flex w-full max-w-[var(--board-size)] items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{msg}</p>
        <Btn variant="ghost" disabled={inMotion} className="shrink-0 px-3 py-2 text-xs" onClick={() => { setDraftMode(st.mode); setDraftTarget(st.target); setConfirmMode(true); }}>Modes</Btn>
        {st.mode === "practice" && <Btn variant="ghost" disabled={inMotion} className="shrink-0 px-3 py-2 text-xs" onClick={() => setSt((s) => ({ ...s, coins: carromRack(), strikerX: 180 }))}>Re-rack</Btn>}
      </div>
      {(!started || confirmMode) && <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Carrom modes">
        <div className="panel w-full max-w-sm p-6">
          <h2 className="font-display text-lg text-secondary">Carrom</h2>
          <p className="mt-2 text-sm text-muted-foreground">{confirmMode ? "Start a new board? Your current match will be replaced." : "Choose your match"}</p>
          <div className="my-5 grid grid-cols-2 gap-2">{CARROM_MODES.map((m) => <Btn key={m.id} variant={draftMode === m.id ? "secondary" : "ghost"} aria-pressed={draftMode === m.id} onClick={() => setDraftMode(m.id)}>{m.name}</Btn>)}</div>
          {draftMode === "points" && <label className="mb-4 block text-sm font-bold">Target score <input aria-label="Target score" type="number" min={5} max={100} value={draftTarget} onChange={(e) => setDraftTarget(Math.max(5, Math.min(100, +e.target.value || 5)))} className="mt-2 w-full rounded-md border border-border bg-muted p-2 text-foreground" /></label>}
          {draftMode === "blitz" && <p className="mb-4 text-sm text-muted-foreground">20 seconds to take each shot</p>}
          <Btn className="w-full" onClick={() => { ended.current = false; setSt((s) => ({ ...s, mode: draftMode, target: draftTarget, coins: carromRack(), score: [0, 0], turn: 0, strikerX: 180, remaining: BLITZ_SECONDS })); setStarted(true); setConfirmMode(false); }}>Start {CARROM_MODES.find((m) => m.id === draftMode)?.name}</Btn>
          {confirmMode && <Btn variant="ghost" className="mt-2 w-full" onClick={() => setConfirmMode(false)}>Cancel</Btn>}
        </div>
      </div>}
    </div>
  );
}
