import { useCallback, useEffect, useState } from "react";
import { setAudio, unlockAudio } from "@/lib/audio";
import {
  type GameId,
  type GameResult,
  type LudoThemeId,
  type SaveSlot,
  type Settings,
  type ThemeId,
  DEFAULT_SETTINGS,
  GAME_NAMES,
  clearSave,
  getSave,
  loadSettings,
  loadStats,
  recordStat,
  saveSettings,
  setSave,
} from "@/lib/store";
import { Btn, Header, StarLogo, BotToggle } from "./ui-kit";
import { cn } from "@/lib/utils";
import Ludo from "@/games/Ludo";
import Chess from "@/games/Chess";
import Snake from "@/games/Snake";
import Carrom from "@/games/Carrom";
import Solitaire from "@/games/Solitaire";
import Hearts from "@/games/Hearts";
import Spades from "@/games/Spades";
import SnakesLadders from "@/games/SnakesLadders";
import { DEATH_SOUNDS, DICE_SOUNDS, MUSIC_TRACKS } from "@/lib/audio-profiles";
import { Settings2 } from "lucide-react";
import { CARROM_MODES, type CarromMode } from "@/lib/carrom-rules";

type Screen = { k: "splash" } | { k: "hub" } | { k: "cards" } | { k: "settings" } | { k: "setup"; id: GameId } | { k: "game"; id: GameId; initial?: unknown };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const GAMES: Record<GameId, React.ComponentType<any>> = { ludo: Ludo, "snakes-ladders": SnakesLadders, chess: Chess, snake: Snake, carrom: Carrom, solitaire: Solitaire, hearts: Hearts, spades: Spades };
const ICONS: Record<GameId, string> = { ludo: "🎲", "snakes-ladders": "🪜", chess: "♛", snake: "🐍", carrom: "🎯", solitaire: "🂡", hearts: "♥", spades: "♠" };
const THEMES: { id: ThemeId; name: string; desc: string }[] = [
  { id: "retro", name: "90s Era", desc: "Neon pixel retro" },
  { id: "futuristic", name: "Futuristic", desc: "Cyberpunk grids" },
  { id: "jungle", name: "Jungle", desc: "Wild flora & wood" },
  { id: "indian", name: "Indian Style", desc: "Festive mandalas" },
];
const LUDO_THEMES: { id: LudoThemeId; name: string; desc: string }[] = [
  { id: "classic", name: "Classic Board", desc: "Original 90s Era colors" },
  { id: "cyberpunk", name: "Cyberpunk 2077 Netrunner", desc: "Neon matrix and server core" },
  { id: "tiki", name: "Tiki Jungle & Coastline", desc: "Tropical camps and carved shrine" },
];
const AVATARS = ["🕹️", "👾", "🦖", "🐯", "🦚", "🚀", "😎", "🤖"];

export function Hub() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>({ k: "splash" });
  const [slot, setSlot] = useState<SaveSlot | null>(null);
  const [over, setOver] = useState<{ id: GameId; r: GameResult } | null>(null);
  const [gameSettings, setGameSettings] = useState(false);
  const [setupPlayers, setSetupPlayers] = useState<2 | 3 | 4>(2);
  const [setupMode, setSetupMode] = useState<CarromMode>("classic");
  const [setupTarget, setSetupTarget] = useState(15);

  useEffect(() => {
    setSettings(loadSettings());
    setSlot(getSave());
    setReady(true);
    const t = setTimeout(() => setScreen({ k: "hub" }), 2600);
    const u = () => unlockAudio();
    window.addEventListener("pointerdown", u);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", u);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    setAudio(settings);
    if (ready) saveSettings(settings);
  }, [settings, ready]);

  const gameId = screen.k === "game" ? screen.id : null;
  const onSave = useCallback((st: unknown) => gameId && setSave(gameId, st), [gameId]);
  const onGameOver = useCallback(
    (r: GameResult) => {
      if (!gameId) return;
      recordStat(gameId, r);
      clearSave();
      setSlot(null);
      setOver({ id: gameId, r });
    },
    [gameId],
  );

  const open = (id: GameId) => {
    setScreen({ k: "setup", id });
  };
  const home = () => {
    setSlot(getSave());
    setScreen({ k: "hub" });
  };
  const startGame = () => {
    if (screen.k !== "setup") return;
    const { id } = screen;
    clearSave();
    setSlot(null);
    if (id === "ludo") {
      const players = setupPlayers === 2 ? [0, 2] : setupPlayers === 3 ? [0, 1, 2] : [0, 1, 2, 3];
      setScreen({ k: "game", id, initial: { players, tokens: [0, 1, 2, 3].map(() => [-1, -1, -1, -1]), turn: 0, dice: 1, rolled: false, winners: [] } });
      return;
    }
    if (id === "snakes-ladders") {
      setScreen({ k: "game", id, initial: { players: setupPlayers, pos: Array(setupPlayers).fill(0), turn: 0, dice: 1 } });
      return;
    }
    if (id === "carrom") {
      setScreen({ k: "game", id, initial: { mode: setupMode, target: Math.max(5, Math.min(100, setupTarget)) } });
      return;
    }
    setScreen({ k: "game", id });
  };

  return (
    <div className="bg-app min-h-screen">
      <div className={cn("mx-auto flex min-h-screen w-full flex-col", screen.k === "game" ? "max-w-6xl" : "max-w-xl")}>
        {screen.k === "splash" && <Splash />}
        {screen.k === "hub" && (
          <Dashboard
            settings={settings}
            slot={slot}
            onOpen={open}
            onCards={() => setScreen({ k: "cards" })}
            onSettings={() => setScreen({ k: "settings" })}
            onBot={(v) => setSettings((s) => ({ ...s, bot: v }))}
            onResume={() => slot && setScreen({ k: "game", id: slot.game, initial: slot.state })}
          />
        )}
        {screen.k === "cards" && (
          <div className="flex-1">
            <Header title="Card Games" onBack={home} />
            <div className="grid gap-3 p-4">
              {(["solitaire", "hearts", "spades"] as GameId[]).map((id) => (
                <GameTile key={id} id={id} onClick={() => open(id)} sub={{ solitaire: settings.bot ? "Computer plays" : "Classic Klondike", hearts: settings.bot ? "vs 3 AI bots" : "4 players, one device", spades: settings.bot ? "Partners vs AI" : "4 players, one device" }[id as "hearts"]} />
              ))}
            </div>
          </div>
        )}
        {screen.k === "settings" && <SettingsScreen settings={settings} setSettings={setSettings} onBack={home} />}
        {screen.k === "setup" && (
          <PreGameSetup
            id={screen.id}
            bot={settings.bot}
            onBot={(v) => setSettings((s) => ({ ...s, bot: v }))}
            players={setupPlayers}
            onPlayers={setSetupPlayers}
            mode={setupMode}
            onMode={setSetupMode}
            target={setupTarget}
            onTarget={setSetupTarget}
            onBack={home}
            onStart={startGame}
          />
        )}
        {screen.k === "game" && (
          <div className="game-experience flex-1 pb-6" data-game={screen.id} data-ludo-theme={screen.id === "ludo" ? settings.ludoTheme : undefined}>
            <Header title={GAME_NAMES[screen.id]} onBack={home} right={<Btn variant="ghost" className="p-2" aria-label="Game settings" title="Music and theme settings" onClick={() => setGameSettings(true)}><Settings2 size={20} /></Btn>} />
            <div className="flex flex-wrap justify-center gap-2 px-2 pb-3">
              {(["snake", "snakes-ladders", "ludo", "carrom"] as GameId[]).map((id) => <Btn key={id} variant={screen.id === id ? "secondary" : "ghost"} className="px-2 py-2 text-xs" onClick={() => { if (screen.id !== id) open(id); }}>{GAME_NAMES[id]}</Btn>)}
            </div>
            {(() => {
              const G = GAMES[screen.id];
              return <G key={screen.id} initial={screen.initial} onSave={onSave} onGameOver={onGameOver} paused={gameSettings || !!over} bot={settings.bot} onBot={(v: boolean) => setSettings((s) => ({ ...s, bot: v }))} />;
            })()}
          </div>
        )}
      </div>
      {gameSettings && <div className="fixed inset-0 z-50 overflow-y-auto bg-background" role="dialog" aria-modal="true" aria-label="Music and theme settings">
        <div className="mx-auto max-w-xl"><SettingsScreen settings={settings} setSettings={setSettings} onBack={() => setGameSettings(false)} /></div>
      </div>}
      {over && (
        <Interstitial
          result={over.r}
          game={GAME_NAMES[over.id]}
          onClose={() => {
            setOver(null);
            home();
          }}
        />
      )}
    </div>
  );
}

function PreGameSetup({
  id,
  bot,
  onBot,
  players,
  onPlayers,
  mode,
  onMode,
  target,
  onTarget,
  onBack,
  onStart,
}: {
  id: GameId;
  bot: boolean;
  onBot: (v: boolean) => void;
  players: 2 | 3 | 4;
  onPlayers: (v: 2 | 3 | 4) => void;
  mode: CarromMode;
  onMode: (v: CarromMode) => void;
  target: number;
  onTarget: (v: number) => void;
  onBack: () => void;
  onStart: () => void;
}) {
  const hasPlayerCount = id === "ludo" || id === "snakes-ladders";
  return (
    <div className="flex flex-1 flex-col">
      <Header title={GAME_NAMES[id]} onBack={onBack} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 px-4 pb-8" aria-label={`${GAME_NAMES[id]} setup`}>
        <div className="text-center">
          <span className="text-5xl" aria-hidden="true">{ICONS[id]}</span>
          <h2 className="mt-3 font-display text-lg text-title">{GAME_NAMES[id]}</h2>
        </div>
        {hasPlayerCount && (
          <section className="panel p-4">
            <h3 className="mb-3 text-sm font-bold">Players</h3>
            <div className="grid grid-cols-3 gap-2">
              {([2, 3, 4] as const).map((count) => (
                <Btn key={count} variant={players === count ? "secondary" : "ghost"} aria-pressed={players === count} onClick={() => onPlayers(count)}>
                  {count} Players
                </Btn>
              ))}
            </div>
          </section>
        )}
        {id === "carrom" && (
          <section className="panel p-4">
            <h3 className="mb-3 text-sm font-bold">Match mode</h3>
            <div className="grid grid-cols-2 gap-2">
              {CARROM_MODES.map((option) => (
                <Btn key={option.id} variant={mode === option.id ? "secondary" : "ghost"} aria-pressed={mode === option.id} onClick={() => onMode(option.id)}>
                  {option.name}
                </Btn>
              ))}
            </div>
            {mode === "points" && (
              <label className="mt-4 block text-sm font-bold">Target score
                <input aria-label="Target score" type="number" min={5} max={100} value={target} onChange={(e) => onTarget(Math.max(5, Math.min(100, Number(e.target.value) || 5)))} className="mt-2 w-full rounded-md border border-border bg-muted p-2 text-foreground" />
              </label>
            )}
            {mode === "blitz" && <p className="mt-3 text-xs text-muted-foreground">20 seconds per turn</p>}
          </section>
        )}
        {id !== "snake" && <BotToggle bot={bot} onBot={onBot} className="w-full" />}
        <Btn className="w-full py-3" onClick={onStart}>Start {GAME_NAMES[id]}</Btn>
      </main>
    </div>
  );
}

function Splash() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <StarLogo className="h-20 w-20 text-secondary animate-bob" />
      <div className="animate-splash text-center">
        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Developed by</p>
        <p className="font-script text-7xl text-title">pstar</p>
      </div>
      <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary" style={{ animation: "splash-bar 2.4s linear forwards", width: "0%" }} />
      </div>
      <style>{`@keyframes splash-bar{to{width:100%}}`}</style>
    </div>
  );
}

function GameTile({ id, onClick, sub, wide }: { id: GameId | "cards"; onClick: () => void; sub?: string; wide?: boolean }) {
  return (
    <Btn variant="ghost" onClick={onClick} className={cn("panel group flex items-center gap-3 p-4 text-left transition active:scale-95 hover:glow", wide && "col-span-2")}>
      <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-2xl text-primary-foreground">{id === "cards" ? "🃏" : ICONS[id]}</span>
      <span>
        <span className="block font-display text-[11px]">{id === "cards" ? "Card Games" : GAME_NAMES[id]}</span>
        {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
      </span>
    </Btn>
  );
}

function Dashboard({
  settings,
  slot,
  onOpen,
  onCards,
  onSettings,
  onBot,
  onResume,
}: {
  settings: Settings;
  slot: SaveSlot | null;
  onOpen: (id: GameId) => void;
  onCards: () => void;
  onSettings: () => void;
  onBot: (v: boolean) => void;
  onResume: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col animate-in fade-in duration-700">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{settings.avatar}</span>
          <span className="text-sm font-bold">{settings.name}</span>
        </div>
        <Btn variant="ghost" className="px-3 py-2" onClick={onSettings} aria-label="Settings">⚙️</Btn>
      </div>
      <h1 className="font-display py-4 text-center text-4xl text-title">90s Era</h1>
      <p className="text-center text-xs text-muted-foreground">Multigame Hub · Offline</p>
      <div className="px-4 pt-4">
        <BotToggle bot={settings.bot} onBot={onBot} className="w-full" />
      </div>
      {slot && (
        <div className="px-4 pt-5">
          <Btn variant="secondary" className="w-full py-4" onClick={onResume}>
            ▶ Resume Game — {GAME_NAMES[slot.game]}
          </Btn>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 p-4">
        <GameTile id="snake" onClick={() => onOpen("snake")} sub="Classic arcade" wide />
        <GameTile id="snakes-ladders" onClick={() => onOpen("snakes-ladders")} sub="Race to 100" wide />
        <GameTile id="ludo" onClick={() => onOpen("ludo")} sub="Four home dice" wide />
        <GameTile id="chess" onClick={() => onOpen("chess")} sub={settings.bot ? "vs Computer" : "2 players"} />
        <GameTile id="carrom" onClick={() => onOpen("carrom")} sub="4 modes · 5 skins" />
        <GameTile id="cards" onClick={onCards} sub="Solitaire · Hearts · Spades" wide />
      </div>
      <div className="mt-auto p-3">
        <div className="flex h-16 items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/50 bg-ad text-xs uppercase tracking-widest text-muted-foreground">
          Ad Banner Placement · 320×50
        </div>
      </div>
    </div>
  );
}

function Interstitial({ result, game, onClose }: { result: GameResult; game: string; onClose: () => void }) {
  const [n, setN] = useState(5);
  useEffect(() => {
    if (n <= 0) return;
    const t = setTimeout(() => setN(n - 1), 1000);
    return () => clearTimeout(t);
  }, [n]);
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-background animate-in fade-in">
      <div className="flex items-center justify-between p-3 text-xs text-muted-foreground">
        <span className="rounded bg-muted px-2 py-1">AD</span>
        <Btn variant="ghost" className="px-3 py-1.5 text-xs" disabled={n > 0} onClick={onClose}>
          {n > 0 ? `Close in ${n}` : "✕ Close"}
        </Btn>
      </div>
      <div className="mx-4 panel p-4 text-center">
        <p className="font-display text-[10px] text-muted-foreground">{game} · Game Over</p>
        <p className={cn("mt-2 text-lg font-bold", result.won ? "text-secondary" : "text-primary")}>{result.message}</p>
        <p className="text-sm text-muted-foreground">Score: {result.score}</p>
      </div>
      <div className="m-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-muted-foreground/50 bg-ad text-center">
        <span className="text-5xl">📺</span>
        <p className="font-display text-xs">Interstitial Ad</p>
        <p className="text-xs text-muted-foreground">Full-screen ad placement mock-up</p>
      </div>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Btn variant="ghost" onClick={() => onChange(!on)} className="flex w-full items-center justify-between border-0 bg-transparent px-0 py-2" role="switch" aria-label={label} aria-checked={on}>
      <span className="font-bold">{label}</span>
      <span className={cn("relative h-7 w-12 rounded-full transition", on ? "bg-primary" : "bg-muted")}>
        <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-foreground transition-all", on ? "left-6" : "left-1")} />
      </span>
    </Btn>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border py-4">
      <h2 className="mb-3 font-display text-[11px] text-secondary">{title}</h2>
      {children}
    </section>
  );
}

function SettingsScreen({ settings, setSettings, onBack }: { settings: Settings; setSettings: (s: Settings) => void; onBack: () => void }) {
  const stats = loadStats();
  const up = (p: Partial<Settings>) => setSettings({ ...settings, ...p });
  return (
    <div className="flex-1 pb-8">
      <Header title="Settings" onBack={onBack} />
      <div className="flex flex-col gap-4 px-4">
        <Section title="Account">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-3xl">{settings.avatar}</span>
            <input
              value={settings.name}
              maxLength={16}
              onChange={(e) => up({ name: e.target.value })}
              className="flex-1 rounded-lg border-2 border-border bg-muted px-3 py-2 font-bold outline-none focus:border-primary"
              aria-label="Player name"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button key={a} onClick={() => up({ avatar: a })} className={cn("h-10 w-10 rounded-lg bg-muted text-xl", settings.avatar === a && "ring-2 ring-primary")}>
                {a}
              </button>
            ))}
          </div>
        </Section>
        <Section title="Change Themes">
          <div className="grid grid-cols-2 gap-2">
            {THEMES.map((t) => (
              <Btn variant="ghost"
                key={t.id}
                data-theme={t.id}
                onClick={() => up({ theme: t.id })}
                className={cn("bg-app rounded-lg border-2 p-3 text-left text-foreground", settings.theme === t.id ? "border-primary glow" : "border-border")}
              >
                <span className="block font-display text-[10px] text-title">{t.name}</span>
                <span className="text-[11px] text-muted-foreground">{t.desc}</span>
              </Btn>
            ))}
          </div>
        </Section>
        <Section title="Ludo Board Style">
          <div className="grid gap-2">
            {LUDO_THEMES.map((style) => (
              <Btn
                key={style.id}
                variant="ghost"
                aria-pressed={settings.ludoTheme === style.id}
                onClick={() => up({ ludoTheme: style.id })}
                className={cn("rounded-lg border-2 p-3 text-left", settings.ludoTheme === style.id ? "border-primary glow" : "border-border")}
              >
                <span className="block font-display text-[10px] text-title">{style.name}</span>
                <span className="text-[11px] text-muted-foreground">{style.desc}</span>
              </Btn>
            ))}
          </div>
        </Section>
        <Section title="Computer Player">
          <BotToggle bot={settings.bot} onBot={(v) => up({ bot: v })} className="w-full" />
          <p className="mt-2 text-xs text-muted-foreground">
            Bots take the other seats in Ludo, Chess, Snake &amp; Ladders, Carrom and the card games, and can play Solitaire for you.
          </p>
        </Section>
        <Section title="Music & Sound">
          <Toggle label="Music" on={settings.music} onChange={(v) => up({ music: v })} />
          <label className="my-3 block text-sm font-bold">Background track
            <select aria-label="Background track" value={settings.musicTrack} onChange={(e) => up({ musicTrack: e.target.value as Settings["musicTrack"] })} className="mt-2 w-full rounded-lg border-2 border-border bg-muted p-3 text-foreground">
              {MUSIC_TRACKS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="my-4 block text-sm font-bold">Music volume <span className="float-right text-muted-foreground">{settings.musicVolume}%</span>
            <input aria-label="Music volume" className="mt-3 w-full accent-primary" type="range" min={0} max={100} value={settings.musicVolume} onChange={(e) => up({ musicVolume: +e.target.value })} />
          </label>
          <Toggle label="SFX" on={settings.sfx} onChange={(v) => up({ sfx: v })} />
          <label className="my-4 block text-sm font-bold">SFX volume <span className="float-right text-muted-foreground">{settings.sfxVolume}%</span>
            <input aria-label="SFX volume" className="mt-3 w-full accent-primary" type="range" min={0} max={100} value={settings.sfxVolume} onChange={(e) => up({ sfxVolume: +e.target.value })} />
          </label>
          <Btn variant="secondary" className="w-full" onClick={() => import("@/lib/audio").then(({ sfx }) => sfx.dice())}>♫ Preview dice sound</Btn>
        </Section>
        <Section title="Audio Options">
          <label className="mb-4 block text-sm font-bold">Death sound
            <select aria-label="Death sound" value={settings.deathSound} onChange={(e) => up({ deathSound: e.target.value as Settings["deathSound"] })} className="mt-2 w-full rounded-lg border-2 border-border bg-muted p-3 text-foreground">
              {DEATH_SOUNDS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="mb-4 block text-sm font-bold">Dice sound
            <select aria-label="Dice sound" value={settings.diceSound} onChange={(e) => up({ diceSound: e.target.value as Settings["diceSound"] })} className="mt-2 w-full rounded-lg border-2 border-border bg-muted p-3 text-foreground">
              {DICE_SOUNDS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="ghost" onClick={() => import("@/lib/audio").then(({ sfx }) => sfx.death())}>♫ Death</Btn>
            <Btn variant="ghost" onClick={() => import("@/lib/audio").then(({ sfx }) => sfx.dice())}>♫ Dice</Btn>
          </div>
        </Section>
        <Section title="Game Reports">
          <div className="grid grid-cols-4 gap-y-2 text-sm">
            <span className="text-xs text-muted-foreground">Game</span>
            <span className="text-center text-xs text-muted-foreground">Played</span>
            <span className="text-center text-xs text-muted-foreground">Won</span>
            <span className="text-center text-xs text-muted-foreground">Best</span>
            {(Object.keys(GAME_NAMES) as GameId[]).map((id) => {
              const s = stats[id] ?? { played: 0, won: 0, high: 0 };
              return (
                <div key={id} className="contents">
                  <span className="font-bold">{ICONS[id]} {GAME_NAMES[id]}</span>
                  <span className="text-center">{s.played}</span>
                  <span className="text-center">{s.won}</span>
                  <span className="text-center">{s.high}</span>
                </div>
              );
            })}
          </div>
        </Section>
        <Section title="About">
          <div className="text-center">
            <p className="font-display text-lg text-title">90s Era</p>
            <p className="text-xs text-muted-foreground">Version 1.0.0</p>
            <p className="mt-2 font-bold">Made for 90s Gamers</p>
            <p className="mt-3 text-xs uppercase tracking-widest text-muted-foreground">Developer</p>
            <p className="font-script text-5xl text-title">pstar</p>
          </div>
        </Section>
      </div>
    </div>
  );
}
