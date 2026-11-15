import { useEffect, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { type Card, type Play, deck, shuffle, sortHand, same, trickWinner } from "@/lib/cards";
import { TrickTable } from "./TrickTable";
import { BotToggle, Btn } from "@/components/ui-kit";

interface S {
  phase: "blind" | "bid" | "play" | "handEnd";
  hands: Card[][];
  bids: (number | null)[];
  blind: boolean[];
  tricks: number[];
  trick: Play[];
  turn: number;
  broken: boolean;
  scores: [number, number];
  bags: [number, number];
  dealer: number;
  last: string;
}
const team = (p: number) => p % 2;

function aiBid(h: Card[]) {
  let b = 0;
  for (const c of h) {
    if (c.s === "S") b += c.r >= 12 ? 1 : 0;
    else if (c.r === 14) b += 1;
    else if (c.r === 13) b += 0.6;
  }
  b += Math.max(0, h.filter((c) => c.s === "S").length - 3);
  return Math.max(1, Math.min(13, Math.round(b)));
}

/** Bot seats bid from their hand up front; human seats bid at the table. */
function deal(scores: [number, number], bags: [number, number], dealer: number, bot: boolean): S {
  const d = shuffle(deck(true));
  const hands = [0, 1, 2, 3].map((i) => sortHand(d.slice(i * 13, i * 13 + 13)));
  const bids = hands.map((h, i) => (i === 0 || !bot ? null : aiBid(h)));
  return { phase: "blind", hands, bids, blind: [false, false, false, false], tricks: [0, 0, 0, 0], trick: [], turn: (dealer + 1) % 4, broken: false, scores, bags, dealer, last: "" };
}

function legalCards(s: S, p: number) {
  const h = s.hands[p];
  if (!s.trick.length) {
    const non = h.filter((c) => c.s !== "S");
    return s.broken || !non.length ? h : non;
  }
  const f = h.filter((c) => c.s === s.trick[0].c.s);
  return f.length ? f : h;
}

/** Bot policy: protect a nil, lead aces, and only spend trumps to win. */
function aiPick(s: S, p: number): Card {
  const L = [...legalCards(s, p)].sort((a, b) => a.r - b.r + (a.s === "S" ? 20 : 0) - (b.s === "S" ? 20 : 0));
  const nil = s.bids[p] === 0;
  if (!s.trick.length) {
    if (nil) return L[0];
    const ace = L.find((c) => c.r === 14 && c.s !== "S");
    return ace ?? L[0];
  }
  const wins = (c: Card) => trickWinner([...s.trick, { p, c }], "S") === p;
  if (nil) {
    const lose = L.filter((c) => !wins(c));
    return lose.length ? lose[lose.length - 1] : L[0];
  }
  const cur = trickWinner(s.trick, "S");
  if (team(cur) === team(p) && s.bids[cur] !== 0) return L[0];
  const w = L.filter(wins);
  return w.length ? w[0] : L[0];
}

export default function Spades({ initial, onSave, onGameOver, bot = false, onBot }: GameProps<S>) {
  const [s, setS] = useState<S>(initial ?? deal([0, 0], [0, 0], 3, bot));
  const names = bot ? ["You", "Bot West", "Partner", "Bot East"] : ["You", "West", "Partner", "East"];
  const bidSeat = s.bids.indexOf(null);
  /** Whose hand sits at the bottom: you when bots play, otherwise the seat to act. */
  const owner = bot ? 0 : bidSeat >= 0 ? bidSeat : s.turn;

  useEffect(() => onSave(s), [s, onSave]);

  function play(p: number, c: Card) {
    sfx.card();
    setS((st) => ({
      ...st,
      hands: st.hands.map((h, i) => (i === p ? h.filter((x) => !same(x, c)) : h)),
      trick: [...st.trick, { p, c }],
      turn: (p + 1) % 4,
      broken: st.broken || c.s === "S",
    }));
  }

  useEffect(() => {
    if (s.phase !== "play") return;
    if (s.trick.length === 4) {
      const t = setTimeout(() => {
        const w = trickWinner(s.trick, "S");
        sfx.move();
        const tricks = s.tricks.map((v, i) => (i === w ? v + 1 : v));
        if (s.bids[w] === 0 && s.tricks[w] === 0) sfx.fail();
        const next: S = { ...s, trick: [], turn: w, tricks, last: `${names[w]} won the trick` };
        if (!next.hands[0].length) {
          const scores: [number, number] = [...s.scores];
          const bags: [number, number] = [...s.bags];
          for (const tm of [0, 1]) {
            const ps = [tm, tm + 2];
            let bid = 0;
            let took = 0;
            for (const p of ps) {
              took += tricks[p];
              const b = s.bids[p]!;
              if (b === 0) {
                const v = s.blind[p] ? 200 : 100;
                scores[tm] += tricks[p] === 0 ? v : -v;
              } else bid += b;
            }
            if (bid > 0) {
              if (took >= bid) {
                scores[tm] += bid * 10 + (took - bid);
                bags[tm] += took - bid;
                if (bags[tm] >= 10) {
                  scores[tm] -= 100;
                  bags[tm] -= 10;
                }
              } else scores[tm] -= bid * 10;
            }
          }
          next.scores = scores;
          next.bags = bags;
          next.phase = "handEnd";
          next.last = "Hand complete";
        }
        setS(next);
      }, 1000);
      return () => clearTimeout(t);
    }
    if (bot && s.turn !== 0) {
      const t = setTimeout(() => play(s.turn, aiPick(s, s.turn)), 650);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, bot]);

  const over = s.phase === "handEnd" && (Math.max(...s.scores) >= 500 || Math.min(...s.scores) <= -200);

  function finish() {
    if (over) {
      const won = s.scores[0] > s.scores[1];
      if (won) sfx.win();
      else sfx.fail();
      onGameOver({ won, score: Math.max(0, s.scores[0]), message: won ? `Your team wins ${s.scores[0]}–${s.scores[1]}!` : `Opponents win ${s.scores[1]}–${s.scores[0]}` });
    } else setS(deal(s.scores, s.bags, (s.dealer + 1) % 4, bot));
  }

  const bid = (n: number, blind = false) => {
    const p = s.phase === "blind" ? 0 : bidSeat;
    if (p < 0) return;
    sfx.click();
    const bids = [...s.bids];
    bids[p] = n;
    const bl = [...s.blind];
    bl[p] = blind;
    const next: S = { ...s, bids, blind: bl };
    next.phase = bids.every((b) => b !== null) ? "play" : "bid";
    setS(next);
  };

  const center =
    s.phase === "blind" ? (
      <div className="panel flex flex-col items-center gap-2 p-4 text-center">
        <p className="font-bold">Bid Blind Nil?</p>
        <p className="text-xs text-muted-foreground">Bet you take zero tricks without seeing your cards: ±200</p>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => bid(0, true)}>Blind Nil</Btn>
          <Btn onClick={() => setS({ ...s, phase: "bid" })}>See Cards</Btn>
        </div>
      </div>
    ) : s.phase === "bid" ? (
      <div className="panel flex flex-col items-center gap-2 p-3 text-center">
        <p className="text-sm font-bold">{bidSeat === 0 ? `Your bid (Partner bid ${s.bids[2] ?? "?"})` : `${names[bidSeat]} to bid`}</p>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 14 }, (_, n) => (
            <button key={n} onClick={() => bid(n)} className="h-8 w-8 rounded bg-primary text-sm font-bold text-primary-foreground active:scale-90">
              {n === 0 ? "Nil" : n}
            </button>
          ))}
        </div>
      </div>
    ) : s.phase === "handEnd" ? (
      <div className="panel flex flex-col items-center gap-1 p-4 text-center text-sm">
        <p className="font-bold">Hand complete</p>
        <p>Your team: {s.scores[0]} (bags {s.bags[0]})</p>
        <p>Opponents: {s.scores[1]} (bags {s.bags[1]})</p>
        <Btn className="mt-2" onClick={finish}>{over ? "Finish" : "Next Hand"}</Btn>
        <BotToggle bot={bot} onBot={onBot} className="w-full" />
      </div>
    ) : s.last && !s.trick.length ? (
      <span className="rounded-full bg-background/70 px-3 py-1 text-xs">{s.last}</span>
    ) : undefined;

  const bidLabel = (p: number) => (s.bids[p] === null ? "?" : s.bids[p] === 0 ? (s.blind[p] ? "Blind Nil" : "Nil") : s.bids[p]);

  return (
    <div>
      <div className="panel mx-2 mb-2 flex justify-between px-3 py-1.5 text-xs font-bold">
        <span>Us {s.scores[0]}</span>
        <span>Race to 500</span>
        <span>Them {s.scores[1]}</span>
      </div>
      <TrickTable
        names={names}
        counts={s.hands.map((h) => h.length)}
        info={[0, 1, 2, 3].map((p) => `bid ${bidLabel(p)} · won ${s.tricks[p]}`)}
        trick={s.trick}
        turn={s.phase === "play" && s.trick.length < 4 ? s.turn : -1}
        seat={owner}
        hand={s.phase === "blind" ? [] : s.hands[owner]}
        legal={s.phase === "play" && s.trick.length < 4 && owner === s.turn ? legalCards(s, owner) : []}
        onPlay={(c) => play(owner, c)}
        center={center}
      />
    </div>
  );
}
