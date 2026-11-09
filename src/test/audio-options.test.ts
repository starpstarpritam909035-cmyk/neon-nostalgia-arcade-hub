import { afterEach, describe, expect, it } from "vitest";
import { DEATH_SOUNDS, DICE_SOUNDS } from "@/lib/audio-profiles";
import { loadSettings, saveSettings } from "@/lib/store";
afterEach(() => localStorage.clear());
describe("event audio preferences", () => {
  it("offers Funny and Serious death profiles", () => {
    expect(DEATH_SOUNDS.map((p) => p.id)).toEqual(["funny", "serious"]);
  });
  it("offers Thampi Bass, dice rattle and digital tick", () => {
    expect(DICE_SOUNDS.map((p) => p.id)).toEqual(["thampi", "rattle", "digital"]);
  });
  it("persists audio choices independently of music and SFX mute", () => {
    saveSettings({ ...loadSettings(), deathSound: "funny", diceSound: "digital", music: false, sfx: true });
    expect(loadSettings()).toMatchObject({ deathSound: "funny", diceSound: "digital", music: false, sfx: true });
  });
  it("adds defaults without discarding an existing theme and volume", () => {
    localStorage.setItem("90s:settings", JSON.stringify({ theme: "jungle", sfxVolume: 25 }));
    expect(loadSettings()).toMatchObject({ theme: "jungle", sfxVolume: 25, deathSound: "serious", diceSound: "thampi" });
  });
});