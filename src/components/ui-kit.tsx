import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/audio";
import { type Card, SUIT_SYM, isRed, rankLabel } from "@/lib/cards";

type Variant = "primary" | "secondary" | "ghost" | "accent";
const V: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground glow",
  secondary: "bg-secondary text-secondary-foreground",
  accent: "bg-accent text-accent-foreground",
  ghost: "bg-muted text-foreground border-2 border-border",
};

export function Btn({
  variant = "primary",
  className,
  onClick,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...p}
      onClick={(e) => {
        sfx.click();
        onClick?.(e);
      }}
      className={cn(
        "rounded-lg px-4 py-2.5 font-bold transition active:scale-95 disabled:opacity-40 disabled:active:scale-100",
        V[variant],
        className,
      )}
    />
  );
}

/** Shared "Play vs Computer" switch used by the lobby, Settings and game setups. */
export function BotToggle({
  bot,
  onBot,
  className,
  label = "Play vs Computer",
}: {
  bot?: boolean | undefined;
  onBot?: ((v: boolean) => void) | undefined;
  className?: string | undefined;
  label?: string | undefined;
}) {
  if (!onBot) return null;
  return (
    <Btn
      variant="ghost"
      role="switch"
      aria-checked={!!bot}
      aria-label={label}
      onClick={() => onBot(!bot)}
      className={cn("flex items-center justify-between gap-3", className)}
    >
      <span className="flex items-center gap-2">
        <span aria-hidden>🤖</span>
        {label}
      </span>
      <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition", bot ? "bg-primary" : "bg-muted")}>
        <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-foreground transition-all", bot ? "left-6" : "left-1")} />
      </span>
    </Btn>
  );
}

export function StarLogo({ className }: { className?: string }) {  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <polygon
        points="50,4 61,38 97,38 68,59 79,94 50,72 21,94 32,59 3,38 39,38"
        fill="currentColor"
        stroke="var(--board-line)"
        strokeWidth="3"
        strokeLinejoin="miter"
      />
      <polygon points="50,4 50,72 61,38" fill="var(--board)" opacity="0.35" />
      <polygon points="97,38 50,72 68,59" fill="var(--board)" opacity="0.35" />
    </svg>
  );
}

export function PlayingCard({
  card,
  faceDown,
  className,
  big,
}: {
  card?: Card;
  faceDown?: boolean;
  className?: string;
  big?: boolean;
}) {
  if (faceDown || !card)
    return (
      <div
        className={cn(
          "glass-card relative rounded-md border-2 border-card-face bg-primary",
          "bg-[repeating-linear-gradient(45deg,transparent_0_4px,color-mix(in_oklab,var(--secondary)_45%,transparent)_4px_7px)]",
          className,
        )}
      />
    );
  const red = isRed(card.s);
  return (
    <div
      className={cn(
        "glass-card relative select-none rounded-md border border-board-line/40 bg-card-face shadow-md",
        red ? "text-suit-red" : "text-suit-black",
        className,
      )}
    >
      <div className={cn("absolute left-1 top-0.5 font-bold leading-none", big ? "text-base" : "text-[11px]")}>
        {rankLabel(card.r)}
        <div>{SUIT_SYM[card.s]}</div>
      </div>
      <div className={cn("absolute inset-0 flex items-center justify-center", big ? "text-3xl" : "text-xl")}>
        {SUIT_SYM[card.s]}
      </div>
    </div>
  );
}

export function Header({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-3 py-3">
      <Btn variant="ghost" className="px-3 py-2 text-sm" onClick={onBack} aria-label="Back">
        ←
      </Btn>
      <h1 className="font-display flex-1 truncate text-sm text-title">{title}</h1>
      {right}
    </div>
  );
}
