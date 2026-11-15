import { useEffect, useState } from "react";
import { sfx } from "@/lib/audio";
import type { GameProps } from "@/lib/store";
import { type Card, type Play, deck, shuffle, sortHand, same, trickWinner } from "@/lib/cards";
import { TrickTable } from "./TrickTable";
import { BotToggle, Btn } from "@/components/ui-kit";

interface S {
  hands: Card[][];
  trick: Play[];
  turn: number;
  taken: number[];
  scores: number[];
  broken: boolean;
  first: boolean;
  phase: "play" | "handEnd";
  last: string;
}
const pts = (c: Card) => (c.s === "H" ? 1 : c.s === "S" && c.r === 12 ? 13 : 0);

function dealHand(scores: number[]): S {
  const d = shuffle(deck(true));
  const hands = [0, 1, 2, 3].map((i) => sortHand(d.slice(i * 13, i * 13 + 13)));
  const turn = hands.findIndex((h) => h.some((c) => c.s === "C" && c.r === 2));
  return { hands, trick: [], turn, taken: [0, 0, 0, 0], scores, broken: false, first: true, phase: "play", last: "" };
}

function legalCards(s: S, p: number): Card[] {
  const h = s.hands[p];
  if (!s.trick.length) {
    if (s.first) return h.filter((c) => c.s === "C" && c.r === 2);
    const nonH = h.filter((c) => c.s !== "H");
    return s.broken || !nonH.length ? h : nonH;
  }
  const led = s.trick[0].c.s;
  const follow = h.filter((c) => c.s === led);
  if (follow.length) return follow;
  if (s.first) {
    const safe = h.filter((c) => !pts(c));
    if (safe.length) return safe;
  }
  return h;
}

/** Bot policy: duck cheap tricks, dodge the Queen, and dump points when stuck. */
function aiPick(s: S, p: number): Card {
  const L = legalCards(s, p);
  const asc = [...L].sort((a, b) => a.r - b.r);
  if (!s.trick.length) {
    const nonS = asc.filter((c) => !(c.s === "S" && c.r >= 12));
    return (nonS.length ? nonS : asc)[0];
  }
  const led = s.trick[0].c.s;
  if (L[0].s === led) {
    const win = Math.max(...s.trick.filter((t) => t.c.s === led).map((t) => t.c.r));
    const under = asc.filter((c) => c.r < win);
    if (under.length) return under[under.length - 1];
    const trickPts = s.trick.reduce((a, t) => a + pts(t.c), 0);
    if (s.trick.length === 3 && trickPts === 0) {
      const noQ = asc.filter((c) => !(c.s === "S" && c.r === 12));
      return (noQ.length ? noQ : asc)[noQ.length ? noQ.length - 1 : 0];
    }
    return asc[0];
  }
  const q = L.find((c) => c.s === "S" && c.r === 12);
  if (q) return q;
  const hearts = asc.filter((c) => c.s === "H");
  if (hearts.length) return hearts[hearts.length - 1];
  return asc[asc.length - 1];
}

export default function Hearts({ initial, onSave, onGameOver, bot = false, onBot }: GameProps<S>) {
  const [s, setS] = useState<S>(initial ?? dealHand([0, 0, 0, 0]));
  const names = bot ? ["You", "Bot West", "Bot North", "Bot East"] : ["You", "West", "North", "East"];
  /** Whose hand sits at the bottom: only you when bots play, otherwise the active seat. */
  const owner = bot ? 0 : s.turn;

  useEffect(() => onSave(s), [s, onSave]);

  function play(p: number, c: Card) {
    sfx.card();
    setS((st) => {
      const hands = st.hands.map((h, i) => (i === p ? h.filter((x) => !same(x, c)) : h));
      return { ...st, hands, trick: [...st.trick, { p, c }], turn: (p + 1) % 4, broken: st.broken || c.s === "H" };
    });
  }

  useEffect(() => {
    if (s.phase !== "play") return;
    if (s.trick.length === 4) {
      const t = setTimeout(() => {
        const w = trickWinner(s.trick);
        const gained = s.trick.reduce((a, x) => a + pts(x.c), 0);
        if (gained >= 13) sfx.fail();
        else sfx.move();
        const taken = s.taken.map((v, i) => (i === w ? v + gained : v));
        const next: S = { ...s, trick: [], turn: w, taken, first: false, last: `${names[w]} took the trick${gained ? ` (+${gained})` : ""}` };
        if (next.hands[0].length === 0) {
          const moon = taken.findIndex((v) => v === 26);
          const add = moon >= 0 ? taken.map((_, i) => (i === moon ? 0 : 26)) : taken;
          const scores = s.scores.map((v, i) => v + add[i]);
          next.scores = scores;
          next.phase = "handEnd";
          next.last = moon >= 0 ? `🌙 ${names[moon]} shot the moon!` : "Hand complete";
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

  const over = s.phase === "handEnd" && Math.max(...s.scores) >= 100;

  function nextHand() {
    if (over) {
      const min = Math.min(...s.scores);
      const won = s.scores[0] === min;
      if (won) sfx.win();
      else sfx.fail();
      onGameOver({ won, score: Math.max(0, 100 - s.scores[0]), message: won ? `You win with ${s.scores[0]} points!` : `${names[s.scores.indexOf(min)]} wins. You: ${s.scores[0]}` });
    } else setS(dealHand(s.scores));
  }

  return (
    <TrickTable
      names={names}
      counts={s.hands.map((h) => h.length)}
      info={s.scores.map((v, i) => `${v} pts · hand ${s.taken[i]}`)}
      trick={s.trick}
      turn={s.phase === "play" && s.trick.length < 4 ? s.turn : -1}
      seat={owner}
      hand={s.hands[owner]}
      legal={s.phase === "play" && s.trick.length < 4 && owner === s.turn ? legalCards(s, owner) : []}
      onPlay={(c) => play(owner, c)}
      center={
        s.phase === "handEnd" ? (
          <div className="panel flex flex-col items-center gap-2 p-4 text-center">
            <p className="font-bold">{s.last}</p>
            {s.scores.map((v, i) => (
              <div key={i} className="text-sm">
                {names[i]}: {v}
              </div>
            ))}
            <Btn onClick={nextHand}>{over ? "Finish" : "Next Hand"}</Btn>
            <BotToggle bot={bot} onBot={onBot} className="w-full" />
          </div>
        ) : s.last && !s.trick.length ? (
          <span className="rounded-full bg-background/70 px-3 py-1 text-xs">{s.last}</span>
        ) : undefined
      }
    />
  );
}
