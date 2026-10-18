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
- Themes are CSS-variable sets keyed by `data-theme` on <html> in src/styles.css; games read colors from tokens (canvas via getComputedStyle) so every theme reskins all games.
- Audio is synthesized with Web Audio in src/lib/audio.ts (no audio files) to keep the app fully offline.
- tsconfig disables noUncheckedIndexedAccess: board/grid game code indexes arrays heavily and the checks added noise without catching real bugs.
