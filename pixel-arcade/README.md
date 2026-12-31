# PIXEL ARCADE

A retro arcade landing page with a React frontend, FastAPI advertisement API, and playable Snake and Pac-Man-inspired games.

## Run locally

The advertisement API uses FastAPI, and Vite proxies `/pops` to it during development.

1. Install Node.js (18+ recommended).
2. Install Python 3.10+.
3. Open the repository root in VS Code.
4. In a terminal from the repository root, install the Python dependencies and start the API:

```bash
python -m pip install -r pixel-arcade/requirements.txt
python -m uvicorn api.main:app --app-dir pixel-arcade --reload --host 127.0.0.1 --port 8000
```

5. In a second terminal, from the repository root, install the frontend dependencies and start Vite:

```bash
npm install --prefix pixel-arcade
npm run dev
```

6. Open the local URL printed by Vite (usually http://localhost:5173).

The frontend requests `GET /pops`; Vite forwards it to `http://127.0.0.1:8000/pops`.
The carousel displays the returned advertisements in API order, rotating every six seconds.

## Test the advertisement API

With the API running, use:

```bash
curl http://127.0.0.1:8000/pops
```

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

The GET advertisement endpoint serves a static list of three advertisements. No database or authentication is used.
The Pac-Man game is an original simplified maze-chase implementation, not a reproduction of the full commercial arcade game.

## PIXEL VAULT CTF challenge

The PIXEL VAULT page is a deliberately vulnerable, local CTF exercise. Its login endpoint uses a disposable in-memory SQLite database containing dummy challenge records only. It is not application authentication and must never be connected to real accounts or production data. Successful challenge access returns an in-memory, challenge-only token; the simulated vault fragment is served only by `GET /vault` when that token is supplied as a Bearer token. Tokens and challenge records are lost when the API process stops.

The punctuation encoder lives in `api/symbol_encoder.py`. Its reversible encoding is challenge obfuscation, not SQL-injection protection. Run the focused endpoint and encoder tests from the `pixel-arcade/` directory:

```bash
python -m unittest api.test_vault
```
