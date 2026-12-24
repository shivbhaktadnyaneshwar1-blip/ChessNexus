# Chess Game

Browser chess app with full rules (via [chess.js](https://github.com/jhlywa/chess.js)), local two-player mode, and a simple computer opponent.

## Features

- Legal move validation, check / checkmate / stalemate, castling, en passant, promotion picker
- Click or drag pieces; highlights for selection, legal targets, and last move
- Move list in SAN notation, undo, flip board, copy PGN
- **2 players** on one device or **vs computer** (you play White; 3-ply minimax engine)

## Quick start

```bash
cd chess-game
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Scripts

| Command        | Description        |
|----------------|--------------------|
| `npm run dev`  | Development server |
| `npm run build`| Production build   |
| `npm run preview` | Preview build   |

## Stack

- React 19 + TypeScript + Vite
- chess.js for rules and PGN