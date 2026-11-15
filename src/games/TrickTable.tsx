import type { ReactNode } from "react";
import { type Card, type Play, same } from "@/lib/cards";
import { PlayingCard } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

const POS = [
  "bottom-2 left-1/2 -translate-x-1/2",
  "left-2 top-1/2 -translate-y-1/2",
  "top-2 left-1/2 -translate-x-1/2",
  "right-2 top-1/2 -translate-y-1/2",
];
const SEAT = [
  "",
  "left-0 top-1/2 -translate-y-1/2",
  "top-0 left-1/2 -translate-x-1/2",
  "right-0 top-1/2 -translate-y-1/2",
];

export function TrickTable({
  names,
  counts,
  info,
  trick,
  turn,
  hand,
  legal,
  onPlay,
  center,
  seat = 0,
}: {
  names: string[];
  counts: number[];
  info: string[];
  trick: Play[];
  turn: number;
  hand: Card[];
  legal: Card[];
  onPlay: (c: Card) => void;
  center?: ReactNode;
  /** Seat whose hand sits at the bottom — seat 0 when bots fill the other chairs. */
  seat?: number;
}) {
  return (
    <div className="flex flex-col gap-2 px-2">
      <div className="felt-stage relative h-[330px] rounded-lg border-4 border-border bg-felt">
        {[1, 2, 3].map((p) => (
          <div key={p} className={cn("absolute flex flex-col items-center gap-1 p-1", SEAT[p])}>
            <div className={cn("rounded-full bg-background/70 px-2 py-0.5 text-[11px] font-bold", turn === p && "ring-2 ring-secondary")}>{names[p]}</div>
            <div className="text-[10px] text-card-face">{info[p]}</div>
            <div className="flex">
              {Array.from({ length: Math.min(counts[p], 6) }, (_, k) => (
                <PlayingCard key={k} faceDown className="-ml-3 h-8 w-6 first:ml-0" />
              ))}
            </div>
          </div>
        ))}
        <div className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2">
          {trick.map((t) => (
            <div key={t.p} className={cn("absolute animate-in zoom-in-50", POS[t.p])}>
              <PlayingCard card={t.c} className="h-[70px] w-[50px]" />
            </div>
          ))}
        </div>
        {center && <div className="absolute inset-0 flex items-center justify-center p-4">{center}</div>}
      </div>
      <div className={cn("flex items-center justify-between px-1 text-xs font-bold", turn === seat && "text-secondary")}>
        <span>{names[seat]}</span>
        <span>{info[seat]}</span>
      </div>
      <div className="flex flex-wrap justify-center gap-y-2 pb-2 pl-5">
        {hand.map((c) => {
          const ok = turn === seat && legal.some((l) => same(l, c));
          return (
            <button
              key={c.s + c.r}
              onClick={() => ok && onPlay(c)}
              className={cn("-ml-5 transition", ok ? "-translate-y-2" : "opacity-60 saturate-50")}
            >
              <PlayingCard card={c} className="h-[76px] w-[54px]" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
