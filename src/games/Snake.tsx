import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { Btn } from "@/components/ui-kit";

const N = 20;
interface P {
  x: number;
  y: number;
}
interface S {
  snake: P[];
  dir: P;
  food: P;
  score: number;
}
function spawn(snake: P[]): P {
  while (true) {
    const f = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
    if (!snake.some((p) => p.x === f.x && p.y === f.y)) return f;
  }
}
function fresh(): S {
  const snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  return { snake, dir: { x: 1, y: 0 }, food: spawn(snake), score: 0 };
}

export default function Snake({ initial, onSave, onGameOver }: GameProps<S>) {
  const st = useRef<S>(initial ?? fresh());
  const pending = useRef<P>(st.current.dir);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(st.current.score);
  const dead = useRef(false);

  const draw = () => {
    const cv = canvas.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const cs = getComputedStyle(document.documentElement);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    const sz = cv.width / N;
    g.fillStyle = v("--muted");
    g.fillRect(0, 0, cv.width, cv.height);
    g.strokeStyle = v("--border");
    g.globalAlpha = 0.25;
    for (let i = 0; i <= N; i++) {
      g.beginPath();
      g.moveTo(i * sz, 0);
      g.lineTo(i * sz, cv.height);
      g.moveTo(0, i * sz);
      g.lineTo(cv.width, i * sz);
      g.stroke();
    }
    g.globalAlpha = 1;
    const s = st.current;
    g.fillStyle = v("--primary");
    g.shadowColor = v("--primary");
    g.shadowBlur = 12;
    g.beginPath();
    g.arc(s.food.x * sz + sz / 2, s.food.y * sz + sz / 2, sz / 2.4, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 6;
    s.snake.forEach((p, i) => {
      g.fillStyle = i === 0 ? v("--secondary") : v("--accent");
      g.shadowColor = v("--accent");
      g.beginPath();
      g.roundRect(p.x * sz + 1, p.y * sz + 1, sz - 2, sz - 2, i === 0 ? 6 : 4);
      g.fill();
      g.strokeStyle = v("--glass-highlight");
      g.globalAlpha = 0.5;
      g.lineWidth = 1.5;
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = v("--glass-frost");
      g.beginPath();
      g.roundRect(p.x * sz + 4, p.y * sz + 3, sz - 8, sz * 0.35, 3);
      g.fill();
    });
    g.shadowBlur = 0;
  };

  useEffect(() => {
    draw();
  });

  useEffect(() => {
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const pause = () => { if (document.hidden) setRunning(false); };
    document.addEventListener("visibilitychange", pause);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", pause); };
  }, []);

  useEffect(() => {
    if (!running) return;
    let ticks = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const s = st.current;
      const d = pending.current;
      const head = { x: s.snake[0].x + d.x, y: s.snake[0].y + d.y };
      const hit =
        head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || s.snake.slice(0, -1).some((p) => p.x === head.x && p.y === head.y);
      if (hit) {
        dead.current = true;
        setRunning(false);
        sfx.death();
        onGameOver({ won: s.score >= 20, score: s.score, message: `You crashed! Score: ${s.score}` });
        return;
      }
      const ate = head.x === s.food.x && head.y === s.food.y;
      const snake = [head, ...s.snake];
      if (!ate) snake.pop();
      else sfx.coin();
      st.current = { snake, dir: d, food: ate ? spawn(snake) : s.food, score: s.score + (ate ? 1 : 0) };
      if (ate) setScore(st.current.score);
      if (++ticks % 4 === 0) onSave(st.current);
      draw();
      timer = setTimeout(step, Math.max(60, 140 - st.current.score * 3));
    };
    timer = setTimeout(step, 140);
    return () => {
      clearTimeout(timer);
      if (!dead.current) onSave(st.current);
    };
  }, [running, onGameOver, onSave]);

  const turn = (x: number, y: number) => {
    const d = st.current.dir;
    if (d.x === -x && d.y === -y) return;
    pending.current = { x, y };
    if (!running && !dead.current) setRunning(true);
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const m: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (m[e.key]) {
        e.preventDefault();
        turn(...m[e.key]);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const touch = useRef<P | null>(null);

  return (
    <div className="game-stage">
      <div className="panel flex w-full max-w-[var(--board-size)] items-center justify-between px-4 py-2 font-bold">
        <span>Score: {score}</span>
        <Btn variant="ghost" className="px-3 py-1 text-xs" onClick={() => setRunning((r) => !r)}>
          {running ? "Pause" : "Play"}
        </Btn>
      </div>
      <div className="game-board relative">
        <canvas
          ref={canvas}
          width={720}
          height={720}
          className="h-full w-full touch-none rounded-lg border-4 border-border glow"
          onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.x;
            const dy = e.changedTouches[0].clientY - touch.current.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
              if (!running && !dead.current) setRunning(true);
              return;
            }
            if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0);
            else turn(0, Math.sign(dy));
          }}
        />
        {!running && !dead.current && (
          <button onClick={() => setRunning(true)} className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/60 font-display text-xs text-title">
            TAP / SWIPE TO PLAY
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <span />
        <Btn variant="ghost" className="h-14 w-14 text-xl" onClick={() => turn(0, -1)}>▲</Btn>
        <span />
        <Btn variant="ghost" className="h-14 w-14 text-xl" onClick={() => turn(-1, 0)}>◀</Btn>
        <Btn variant="ghost" className="h-14 w-14 text-xl" onClick={() => turn(0, 1)}>▼</Btn>
        <Btn variant="ghost" className="h-14 w-14 text-xl" onClick={() => turn(1, 0)}>▶</Btn>
      </div>
    </div>
  );
}
