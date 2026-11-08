import { Btn } from "./ui-kit";
import { cn } from "@/lib/utils";
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export function Dice({ value, rolling, disabled, label, onRoll, className }: {
  value: number; rolling?: boolean; disabled?: boolean; label: string; onRoll: () => void; className?: string;
}) {
  return <Btn variant="ghost" aria-label={label} title={label} disabled={disabled} onClick={onRoll}
    className={cn("game-die border-board-line bg-card-face text-suit-black disabled:opacity-70", rolling && "animate-dice", className)}>
    <span className="grid h-full w-full grid-cols-3 grid-rows-3" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => <span key={i} className="flex items-center justify-center">
        {PIPS[value]?.includes(i) && <span className="die-pip" />}
      </span>)}
    </span>
  </Btn>;
}