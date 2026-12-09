# 90s era

Create a comprehensive, fully functional offline Multigame Hub mobile app titled "90s Era". The app must feel alive, dynamic, and polished.



1. OPENING SPLASH SCREEN & BRANDING:

- Implement an opening splash screen that appears for 2-3 seconds when the app launches. 

- In the center of this opening screen, display the developer credit: "Developed by pstar". 

- Explicitly style the developer name "pstar" using an elegant, fluid cursive/script typography font style.

- Once the splash screen finishes loading, smoothly transition to the main dashboard.

- Title the main dashboard "90s Era" using a retro, vibrant font.

- Remove any existing global leaderboard screens.

- In every game that features a player base/home layout (like Ludo), incorporate a sleek, sharp Star logo design embedded into the center of each player's starting home quadrant.



2. GLOBAL THEMES & AUDIO (SETTING MENU):

Build a master Settings Menu that includes the following clear sections:

- Account: A simple local profile layout showing the player's custom avatar and name.

- Change Themes: A toggle that instantly updates the visual skin across the entire app and all games. The themes are:

  * 90s Era (Default retro neon/pixel style)

  * Futuristic (Neon cyberpunk, glowing grids, sci-fi accents)

  * Jungle (Deep green flora, wood textures, wild nature vines)

  * Indian Style (Classic vibrant festive colors, traditional mandalas, and patterns)

- Sound Controls: Master toggle switches for Music and SFX.

- Game Reports / Scoreboard: A clean dashboard split by game name, displaying local historical stats (Games Played, Games Won, Highest Score).

- About: A credits section detailing the app version info, "Made for 90s Gamers", and explicitly listing the Developer Name: pstar (rendered in a matching stylish cursive font).



3. AUDIO DESIGN (FEEL ALIVE):

Program realistic, immersive audio feedback for all standard interactions (ensure the engine synthesizes or uses audio objects):

- Dice Roll Sound: A satisfying rolling sound packed with a noticeable deep bass punch.

- Player Movement Sound: A sharp, rhythmic ticking or sliding sound as tokens or characters advance.

- Player Defeat / Elimination: A lighthearted, humorous, comical "fail" sound effect to keep the game fun.



4. FULLY FUNCTIONAL GAMEPLAY ENGINE:

Ensure the core game buttons launch fully interactive, bug-free offline gameplay loops:

- Ludo: A local pass-and-play board layout with functional physics-based dice rolling, token movement tracking, and home-stretch rules.

- Chess: A fully functional 2D chessboard setup with standard turn validation (captures, check, checkmate) for local 2-player mode.

- Snake: A responsive grid canvas arcade game with fluid on-screen gesture or button controls, random food spawning, and self-collision detection.

- Carrom: A local 2-player board simulation with smooth sliding striker mechanics, target coins, and pocket detection.

- Card Games Selection Menu: Clicking "Card Games" opens a sub-lobby containing:

  * Solitaire: Classic Klondike rules with drag-and-drop card movements, foundation piles, and a draw deck.

  * Hearts: A 4-player trick-taking card game against 3 local smart AI bots, implementing shooting the moon, avoiding the Queen of Spades, and point tracking.

  * Spades: A traditional partnership trick-taking game against local AI bots with bidding rounds, blind nil rules, and total score tracking.



5. MONETIZATION & CORE ENGINE REQUIREMENTS:

- Ad Placement: Integrate a clearly visible "Ad Container Box / Banner Placement" at the bottom of the main dashboard.

- Game Over Trigger: Every single time a match ends or a player hits a game-over state across any of the games (including all three card game variants), trigger a full-screen interstitial ad mock-up window before allowing them to return to the main hub menu.

- Critical System Additions: Implement an automatic local "Auto-Save Game State" feature so if the app minimizes mid-match, the player doesn't lose their current active board or card progress. Add a clean "Resume Game" button directly on the main lobby dashboard.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://neon-nostalgia-arcade-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/545b0ae6-eb15-4d04-b596-0543fb50e500).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
