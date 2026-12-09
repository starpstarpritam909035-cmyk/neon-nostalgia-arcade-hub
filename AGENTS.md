<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Game engines live in src/games/* and share the `GameProps` contract from src/lib/store.ts (initial/onSave/onGameOver) so the hub can auto-save, resume, and show the interstitial uniformly.
- Global themes are CSS-variable sets keyed by `data-theme` on <html>; game-only skins are scoped to that game wrapper so visual variants never alter shared rules or saved state.
- Audio is synthesized with Web Audio in src/lib/audio.ts (no audio files) to keep the app fully offline.
- Audio profiles and track definitions live in src/lib/audio-profiles.ts; shared Settings drives both audio and visual themes so switches apply uniformly.
- Shared Dice controls and pure game-rules helpers support both race games; turn permissions are enforced inside roll handlers, not just disabled controls.
- Core game boards use shared game-stage/game-board sizing utilities so theme changes never change their geometry.
- tsconfig disables noUncheckedIndexedAccess: board/grid game code indexes arrays heavily and the checks added noise without catching real bugs.
- Carrom scoring and mode transitions live in pure carrom-rules helpers; its renderer reads locally scoped skin tokens, preserving legacy saves and canvas coordinates.
- Premium depth is CSS-only using shared board, token, card and glass tokens; do not change board coordinates or rule engines for visual effects.
- Computer-opponent decisions live in pure helpers in src/lib/bots.ts; each game enables them through the shared Settings.bot flag and GameProps bot/onBot so one switch drives every seat.
- Fresh game launches pass through a Hub pre-game screen; Ludo and Carrom setup is handed to their engines as initial state, keeping quick-switch controls exclusive to active matches.
