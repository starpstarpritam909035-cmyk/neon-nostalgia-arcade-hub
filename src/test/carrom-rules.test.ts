import { describe, expect, it } from "vitest";
import { baselineY, carromRack, clampToBaseline, expireCarromTurn, normalizeCarrom, resolveCarromShot } from "@/lib/carrom-rules";

describe("Carrom modes and save compatibility", () => {
  it("preserves the positions, scores and current turn in an existing save", () => {
    const coins = [{ x: 80, y: 95, k: "b" as const }];
    const s = normalizeCarrom({ coins, score: [4, 7], turn: 1 });
    expect(s.coins).toEqual(coins); expect(s.score).toEqual([4, 7]); expect(s.turn).toBe(1); expect(s.mode).toBe("classic");
  });
  it("Classic awards 1 for own coins and 3 for the red Queen", () => {
    const r = resolveCarromShot(normalizeCarrom(), carromRack(), ["w", "q", "b"], false);
    expect(r.score).toEqual([4, 1]); expect(r.turn).toBe(0);
  });
  it("Classic ends when either colour clears, using the existing score winner", () => {
    const r = resolveCarromShot(normalizeCarrom({ score: [4, 6] }), [{ x: 180, y: 180, k: "b" }], ["w"], false);
    expect(r.winner).toBe(1);
  });
  it("Points ends at the selected target total", () => {
    const s = normalizeCarrom({ mode: "points", target: 15, score: [14, 4] });
    expect(resolveCarromShot(s, carromRack(), ["w"], false).winner).toBe(0);
    expect(resolveCarromShot(s, carromRack(), [], false).winner).toBe(null);
  });
  it("Points re-racks below the target without resetting cumulative scores", () => {
    const r = resolveCarromShot(normalizeCarrom({ mode: "points", target: 15, score: [5, 3] }), [], ["w"], false);
    expect(r.rerack).toBe(true); expect(r.score).toEqual([6, 3]); expect(r.winner).toBe(null);
  });
  it("Blitz switches player when the shot clock expires", () => {
    const s = expireCarromTurn(normalizeCarrom({ mode: "blitz", remaining: 0, turn: 0 }));
    expect(s.turn).toBe(1); expect(s.remaining).toBeGreaterThan(0);
  });
  it("Practice never ends or awards competitive points, and re-racks after clearing", () => {
    const r = resolveCarromShot(normalizeCarrom({ mode: "practice" }), [], ["w", "q"], true);
    expect(r.winner).toBe(null); expect(r.score).toEqual([0, 0]); expect(r.turn).toBe(0); expect(r.rerack).toBe(true);
  });
  it("a pocketed striker loses one point without a negative score or bonus turn", () => {
    const r = resolveCarromShot(normalizeCarrom(), carromRack(), [], true);
    expect(r.score).toEqual([0, 0]); expect(r.keep).toBe(false); expect(r.turn).toBe(1);
  });
  it("keeps a dragged striker inside its own baseline band", () => {
    expect(clampToBaseline(500, 400, 0)).toEqual([278, 310]);
    expect(clampToBaseline(10, 0, 1)).toEqual([82, 50]);
  });
  it("gives an older save a striker resting on its player's baseline", () => {
    expect(normalizeCarrom({ turn: 1 }).strikerY).toBe(baselineY(1));
    expect(normalizeCarrom({ turn: 0, strikerX: 120 }).strikerX).toBe(120);
  });
});