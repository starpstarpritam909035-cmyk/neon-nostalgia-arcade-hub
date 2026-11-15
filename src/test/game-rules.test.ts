import { describe, expect, it } from "vitest";
import { canMoveLudo, canRollLudo, ladderMove, tokenRewindPath } from "@/lib/game-rules";
import { AUDIO_PROFILES, MUSIC_TRACKS } from "@/lib/audio-profiles";

describe("game rules", () => {
  it("only lets the active Ludo player roll their own dice", () => {
    expect(canRollLudo(2, 2, false, false, [0, 2])).toBe(true);
    expect(canRollLudo(0, 2, false, false, [0, 2])).toBe(false);
  });
  it("requires a 6 to leave the Ludo home", () => {
    expect(canMoveLudo(-1, 5)).toBe(false);
    expect(canMoveLudo(-1, 6)).toBe(true);
  });
  it("never moves a Ludo token already at the finish", () => {
    expect(canMoveLudo(56, 1)).toBe(false);
    expect(canMoveLudo(55, 1)).toBe(true);
  });
  it("blocks Ludo dice once rolled or during a roll", () => {
    expect(canRollLudo(0, 0, true, false, [0, 1, 2, 3])).toBe(false);
    expect(canRollLudo(0, 0, false, true, [0, 1, 2, 3])).toBe(false);
  });
  it("uses a distinct deep bass profile for every theme", () => {
    expect(Object.values(AUDIO_PROFILES).map((p) => p.bass)).toEqual([58, 42, 72, 65]);
    expect(new Set(Object.values(AUDIO_PROFILES).map((p) => p.wave)).size).toBe(4);
  });
  it("offers four different background tracks", () => {
    expect(MUSIC_TRACKS.map((t) => t.id)).toEqual(["arcade", "night-drive", "forest", "festival"]);
    expect(new Set(MUSIC_TRACKS.map((t) => t.notes.join())).size).toBe(4);
  });
  it("needs an exact roll to reach 100", () => {
    expect(ladderMove(98, 3).destination).toBe(98);
    expect(ladderMove(98, 2).destination).toBe(100);
  });
  it("climbs ladders and slides down snakes", () => {
    expect(ladderMove(1, 3).destination).toBe(25);
    expect(ladderMove(24, 3).destination).toBe(5);
  });
  it("walks a captured token back cell by cell into its home yard", () => {
    expect(tokenRewindPath(6)).toEqual([5, 4, 3, 2, 1, 0, -1]);
    expect(tokenRewindPath(0)).toEqual([-1]);
    const long = tokenRewindPath(30);
    expect(long[long.length - 1]).toBe(-1);
    expect(long).toEqual([28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 8, 6, 4, 2, 0, -1]);
  });
});
