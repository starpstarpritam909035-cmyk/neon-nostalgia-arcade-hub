import { describe, expect, it } from "vitest";
import { canMoveLudo, canRollLudo, ladderMove } from "@/lib/game-rules";

describe("game rules", () => {
  it("only lets the active Ludo player roll their own dice", () => {
    expect(canRollLudo(2, 2, false, false, [0, 2])).toBe(true);
    expect(canRollLudo(0, 2, false, false, [0, 2])).toBe(false);
  });
  it("requires a 6 to leave the Ludo home", () => {
    expect(canMoveLudo(-1, 5)).toBe(false);
    expect(canMoveLudo(-1, 6)).toBe(true);
  });
  it("needs an exact roll to reach 100", () => {
    expect(ladderMove(98, 3).destination).toBe(98);
    expect(ladderMove(98, 2).destination).toBe(100);
  });
  it("climbs ladders and slides down snakes", () => {
    expect(ladderMove(1, 3).destination).toBe(25);
    expect(ladderMove(24, 3).destination).toBe(5);
  });
});
