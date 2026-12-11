# The Last Deployment

**Build it. Deploy it. Save it.**

**Play it:** https://junemariasudhil.github.io/Last-Deployment/

A mobile-first technical escape-room game about LLMOps and AI deployment engineering, built for a college Career Carnival. Players scan a QR code and become the emergency engineer who has 20 minutes to restore **CampusAI**, a failing college assistant.

## Missions

| # | Mission | What players do | Concepts |
|---|---------|-----------------|----------|
| 01 | The Traffic Overload | Read a monitoring dashboard, calculate spare capacity, rebalance traffic with sliders, size an auto-scaling fleet | Load balancing, auto-scaling |
| 02 | The Container Crisis | Diagnose a `CrashLoopBackOff` from `kubectl` logs, order a recovery runbook (with a trap card), match tools | Docker, Kubernetes, logs |
| 03 | The Hallucination Protocol | Weigh conflicting evidence, write a grounded answer, refuse to invent, rebuild a RAG pipeline | Hallucination, RAG, evaluation |
| 04 | The Broken Deployment | Pick the rollback target, repair the CI/CD pipeline, match tools, make the emergency call | Git, CI/CD, rollback |
| 05 | Project Resurrection | Build the architecture blueprint, assign seven tools, run the final audit, enter the four launch codes | End-to-end LLMOps |

Every challenge is validated locally (no backend, no AI grading). Text answers are case-insensitive and accept equivalent wording; numbers accept commas, units and words ("1,400", "1.4k", "one").

## Features

- Cinematic boot sequence, failure alert with glitch, mission briefings and "mission cleared" stamps
- Persistent control-room HUD: role, app, mission progress, 20:00 countdown, system health, score, hint, sound, music, pause
- Overtime mode when the timer expires (−100 points, progress kept)
- Drag and drop built on pointer events, so it works with touch, mouse and pen, plus a tap-to-place alternative and arrow buttons everywhere
- Score out of 1,000 (200 per mission): −5 per wrong attempt (first 3 per challenge), −10 per hint, 40-point completion bonus per mission
- Four ranks, a final deployment sequence and a completion certificate
- Progress saved in `localStorage`, so a refresh never loses a run
- Original procedural audio (Web Audio): ambient score and effects, nothing plays before the first tap
- Respects `prefers-reduced-motion`

## Stall leaderboard (optional)

For running the game at a stall with several players at once:

1. Create a free Supabase project (sign in with GitHub), run the table setup from `src/lib/leaderboard.js` in its SQL editor, and put the project URL and publishable key in `src/lib/config.js`.
2. On the stall laptop open the game address with `#host` at the end, e.g. `https://junemariasudhil.github.io/Last-Deployment/#host`. It shows the live leaderboard and a QR code to scan.
3. Press **Start new round**. Players who start a game while the round is open appear on the board.
4. The round closes automatically after the chosen number of players finish (3 by default). Everyone still playing sees the final standings.

Ranking: most challenges completed, then highest score, then earliest time. Without a database URL the game is single-player and the leaderboard is hidden.

## Develop

```bash
npm install
```

```bash
npm run dev
```

## Build

```bash
npm run build
```

`vite-plugin-singlefile` inlines everything into one self-contained `dist/index.html` (~300 KB, ~92 KB gzipped) that can be hosted anywhere and linked from a QR code.

Every push to `main` rebuilds the game and republishes it to GitHub Pages automatically (`.github/workflows/deploy.yml`).

## Code map

```
src/
  App.jsx              screen flow, timer, persistence, overlays
  lib/
    missions.js        story, hints, lessons, points, ranks
    store.js           reducer, scoring, save/load
    validate.js        answer checking
    drag.jsx           touch-friendly drag and drop
    audio.js           procedural music and sound effects
  components/          intro, HUD, challenge card, terminal, network map, finale
  puzzles/             sequence, matching, traffic balancer, architecture builder
  missions/            Mission1.jsx … Mission5.jsx
```
