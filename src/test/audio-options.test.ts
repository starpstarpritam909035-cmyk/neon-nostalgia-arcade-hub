import { afterEach, describe, expect, it } from "vitest";
import { DEATH_SOUNDS, DICE_SOUNDS } from "@/lib/audio-profiles";
import { HISS_GAIN } from "@/lib/audio";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "@/lib/store";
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
  it("boosts the capture hiss 25% above a normal effect", () => {
    expect(HISS_GAIN).toBe(1.25);
  });
  it("defaults an older save to playing against the computer and remembers the switch", () => {
    localStorage.setItem("90s:settings", JSON.stringify({ theme: "retro" }));
    expect(loadSettings().bot).toBe(true);
    saveSettings({ ...loadSettings(), bot: false });
    expect(loadSettings().bot).toBe(false);
  });
  it("keeps the original Ludo board style by default and persists style choices", () => {
    expect(DEFAULT_SETTINGS.ludoTheme).toBe("classic");
    saveSettings({ ...loadSettings(), ludoTheme: "cyberpunk" });
    expect(loadSettings().ludoTheme).toBe("cyberpunk");
  });
});