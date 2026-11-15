import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { type Card } from "@/lib/cards";
import { SUIT_SYM, SUITS } from "@/lib/cards";
import { type Dst, type SolitaireState, type Src, canDrop, cardsOf, deal, doMove } from "@/lib/solitaire-rules";
import { solitaireBotStep } from "@/lib/bots";
import { BotToggle, Btn, PlayingCard } from "@/components/ui-kit";

export default function Solitaire({ initial, onSave, onGameOver, bot = false, onBot }: GameProps<SolitaireState>) {
  const [s, setS] = useState<SolitaireState>(initial ?? deal());
  const [drag, setDrag] = useState<{ src: Src; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const done = useRef(false);
  const draws = useRef(0);

  useEffect(() => {
    onSave(s);
    if (!done.current && s.found.every((f) => f.length === 13)) {
      done.current = true;
      sfx.win();
      setTimeout(() => onGameOver({ won: true, score: s.score + 100, message: `You solved it in ${s.moves} moves!` }), 800);
    }
  }, [s, onSave, onGameOver]);

  // Computer seat: play the best transfer it can find, otherwise draw.
  useEffect(() => {
    if (!bot || done.current) return;
    const id = setTimeout(() => {
      const step = solitaireBotStep(s);
      if (step) {
        draws.current = 0;
        sfx.card();
        setS(doMove(s, step.src, step.dst));
        return;
      }
      // A full pass of the stock with nothing to play means the deal is stuck.
      if (draws.current++ > s.stock.length + s.waste.length) return;
      drawStock();
    }, 620);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, bot]);

  function tryAuto(src: Src) {
    const cards = cardsOf(s, src);
    const dsts: Dst[] = [...[0, 1, 2, 3].map((i) => ({ to: "found" as const, i })), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ to: "tab" as const, i }))];
    for (const d of dsts) {
      if (d.to === "tab" && src.from === "tab" && src.i === d.i) continue;
      if (canDrop(s, cards, d)) {
        sfx.card();
        setS(doMove(s, src, d));
        return;
      }
    }
  }

  function drawStock() {
    sfx.card();
    if (!s.stock.length) setS({ ...s, stock: [...s.waste].reverse(), waste: [], score: Math.max(0, s.score - 20) });
    else setS({ ...s, stock: s.stock.slice(0, -1), waste: [...s.waste, s.stock[s.stock.length - 1]] });
  }

  const down = (src: Src) => (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ src, x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved });
  };
  const up = (e: React.PointerEvent) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) return tryAuto(d.src);
    const els = document.elementsFromPoint(e.clientX, e.clientY);
    const target = els.map((el) => (el as HTMLElement).dataset?.drop).find(Boolean);
    if (!target) return;
    const [kind, idx] = target.split("-");
    const dst: Dst = kind === "found" ? { to: "found", i: +idx } : { to: "tab", i: +idx };
    if (canDrop(s, cardsOf(s, d.src), dst)) {
      sfx.card();
      setS(doMove(s, d.src, dst));
    }
  };

  const isDragged = (src: Src, j?: number) => {
    if (!drag?.moved) return false;
    const a = drag.src;
    if (a.from !== src.from) return false;
    if (a.from === "tab" && src.from === "tab") return a.i === src.i && j !== undefined && j >= a.j;
    if (a.from === "found" && src.from === "found") return a.i === src.i;
    return a.from === "waste";
  };

  const W = "w-[calc((100vw-3rem)/7)] max-w-[56px]";
  const H = "aspect-[5/7]";

  return (
    <div className="flex select-none flex-col gap-3 px-2" onPointerMove={move} onPointerUp={up}>
      <div className="panel flex items-center justify-between px-3 py-2 text-sm font-bold">
        <span>Score {s.score}</span>
        <span>Moves {s.moves}</span>
        <Btn variant="ghost" className="px-2 py-1 text-xs" onClick={() => onGameOver({ won: false, score: s.score, message: "You gave up. Better luck next deal!" })}>
          Give up
        </Btn>
      </div>
      <BotToggle bot={bot} onBot={onBot} label="Computer plays" className="w-full" />
      <div className="felt-stage mx-auto w-full max-w-md rounded-lg bg-felt p-2">
        <div className="flex gap-1">
          <button onClick={drawStock} className={`${W} ${H}`} aria-label="Draw">
            {s.stock.length ? <PlayingCard faceDown className="h-full w-full" /> : <div className="flex h-full w-full items-center justify-center rounded-md border-2 border-dashed border-card-face/50 text-card-face/70">↻</div>}
          </button>
          <div className={`${W} ${H}`}>
            {s.waste.length > 0 && (
              <div onPointerDown={down({ from: "waste" })} className={`h-full w-full touch-none ${isDragged({ from: "waste" }) ? "opacity-30" : ""}`}>
                <PlayingCard card={s.waste[s.waste.length - 1]} className="h-full w-full" />
              </div>
            )}
          </div>
          <div className={W} />
          {s.found.map((f, i) => (
            <div key={i} data-drop={`found-${i}`} className={`${W} ${H} rounded-md border-2 border-dashed border-card-face/40`}>
              {f.length ? (
                <div onPointerDown={down({ from: "found", i })} className={`pointer-events-auto h-full w-full touch-none ${isDragged({ from: "found", i }) ? "opacity-30" : ""}`} data-drop={`found-${i}`}>
                  <PlayingCard card={f[f.length - 1]} className="h-full w-full" />
                </div>
              ) : (
                <div className="flex h-full items-center justify-center text-2xl text-card-face/40">{SUIT_SYM[SUITS[i]]}</div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex min-h-[360px] gap-1">
          {s.tab.map((col, i) => (
            <div key={i} data-drop={`tab-${i}`} className={`${W} relative min-h-full`}>
              {col.length === 0 && <div data-drop={`tab-${i}`} className={`${H} w-full rounded-md border-2 border-dashed border-card-face/40`} />}
              {col.map((t, j) => {
                const top = col.slice(0, j).reduce((a, x) => a + (x.up ? 22 : 8), 0);
                return (
                  <div
                    key={j}
                    data-drop={`tab-${i}`}
                    className={`absolute left-0 w-full ${H} touch-none ${isDragged({ from: "tab", i, j: 0 }, j) ? "opacity-30" : ""}`}
                    style={{ top }}
                    onPointerDown={t.up ? down({ from: "tab", i, j }) : undefined}
                  >
                    <PlayingCard card={t.c} faceDown={!t.up} className="h-full w-full" />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">{bot ? "The computer is playing this deal" : "Drag cards to move · tap a card to auto-move"}</p>
      {drag?.moved && (
        <div className="pointer-events-none fixed z-50" style={{ left: drag.x - drag.ox, top: drag.y - drag.oy }}>
          {cardsOf(s, drag.src).map((c: Card, k) => (
            <div key={k} className="w-[calc((100vw-3rem)/7)] max-w-[56px]" style={{ marginTop: k ? -52 : 0 }}>
              <PlayingCard card={c} className={`${H} w-full shadow-2xl`} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
