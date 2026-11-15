import { describe, expect, it } from "vitest";
import { carromBotPlan, chessBotMove, ludoBotChoice, solitaireBotStep } from "@/lib/bots";
import { BASELINE_BAND, baselineY, normalizeCarrom } from "@/lib/carrom-rules";
import { apply, inCheck, legal, type ChessBoard } from "@/lib/chess-rules";
import { type SolitaireState } from "@/lib/solitaire-rules";

describe("Ludo bot", () => {
  it("captures an opponent instead of advancing a farther token", () => {
    const tokens = [[5, 30, -1, -1], [-1, -1, -1, -1], [33, -1, -1, -1], [-1, -1, -1, -1]];
    expect(ludoBotChoice(tokens, 0, 2, [0, 2])).toBe(0);
  });
  it("advances the token closest to home when no capture is on", () => {
    const tokens = [[5, 30, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]];
    expect(ludoBotChoice(tokens, 0, 2, [0, 2])).toBe(1);
  });
  it("reports no move when nothing can leave the yard", () => {
    const yards = [0, 1, 2, 3].map(() => [-1, -1, -1, -1]);
    expect(ludoBotChoice(yards, 0, 3, [0, 2])).toBe(-1);
  });
});

describe("Chess bot", () => {
  it("grabs a hanging queen", () => {
    const b: ChessBoard = Array(64).fill(null);
    b[4] = "bK";
    b[60] = "wK";
    b[28] = "bP";
    b[35] = "wQ";
    expect(chessBotMove(b, "b")).toEqual([28, 35]);
  });
  it("only ever plays a legal move that keeps its king safe", () => {
    const b: ChessBoard = Array(64).fill(null);
    b[4] = "bK";
    b[12] = "bR";
    b[36] = "wR";
    b[60] = "wK";
    const m = chessBotMove(b, "b");
    expect(m).not.toBeNull();
    const [from, to] = m!;
    expect(legal(b, from)).toContain(to);
    expect(inCheck(apply(b, from, to), "b")).toBe(false);
  });
});

describe("Carrom bot", () => {
  it("places its striker on its own baseline and flicks into the board", () => {
    const plan = carromBotPlan(normalizeCarrom({ coins: [{ x: 180, y: 120, k: "w" }], turn: 0 }));
    expect(plan.x).toBeGreaterThanOrEqual(82);
    expect(plan.x).toBeLessThanOrEqual(278);
    expect(Math.abs(plan.y - baselineY(0))).toBeLessThanOrEqual(BASELINE_BAND);
    expect(plan.vy).toBeLessThan(0);
  });
  it("lines up behind one of its own coins, not the opponent's", () => {
    const coins = [{ x: 100, y: 200, k: "w" as const }, { x: 260, y: 120, k: "b" as const }];
    expect(carromBotPlan(normalizeCarrom({ coins, turn: 0 })).x).toBeLessThan(180);
    expect(carromBotPlan(normalizeCarrom({ coins, turn: 1 })).x).toBeGreaterThan(180);
  });
});

describe("Solitaire bot", () => {
  it("banks a card to the foundation before shuffling between columns", () => {
    const s: SolitaireState = {
      stock: [],
      waste: [{ s: "S", r: 2 }],
      found: [[{ s: "S", r: 1 }], [], [], []],
      tab: [[{ c: { s: "H", r: 3 }, up: true }], [], [], [], [], [], []],
      moves: 0,
      score: 0,
    };
    const step = solitaireBotStep(s);
    expect(step?.src).toEqual({ from: "waste" });
    expect(step?.dst).toEqual({ to: "found", i: 0 });
  });
  it("reports no move when nothing can be played", () => {
    const s: SolitaireState = {
      stock: [],
      waste: [{ s: "S", r: 2 }],
      found: [[], [], [], []],
      tab: [[{ c: { s: "S", r: 9 }, up: true }], [], [], [], [], [], []],
      moves: 0,
      score: 0,
    };
    expect(solitaireBotStep(s)).toBeNull();
  });
});
