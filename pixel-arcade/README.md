# PIXEL ARCADE

A frontend-only retro arcade landing page with playable Snake and Pac-Man-inspired games.

## Run locally

1. Install Node.js (18+ recommended).
2. Open this folder in VS Code.
3. In the terminal run:

```bash
npm install
npm run dev
```

4. Open the local URL printed by Vite (usually http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

## Features

- Generated neon arcade-room artwork used as the cabinet background.
- Home screen, game selection screen, Snake and Pac-Man game states.
- Snake: grid movement, food, growth, collision detection, score and persistent high score.
- Pac-Man-inspired maze: pellets, power pellets, moving ghosts, lives, score, win/game-over states.
- Keyboard controls: arrows or WASD; Space/Escape pauses.
- Touch directional pad on smaller screens.
- High scores stored in browser localStorage.

## Notes

This is entirely client-side. No server, account system, database or API is used.
The Pac-Man game is an original simplified maze-chase implementation, not a reproduction of the full commercial arcade game.
