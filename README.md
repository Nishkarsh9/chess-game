# Chess

A two-player chess game for one screen, built with React. The rules engine is written from scratch, with no chess library.

## Run it

Requires Node.js 18 or later.

```bash
npm install
npm run dev      # then open the address it prints
npm test         # rules tests
npm run build    # production build in dist/
```

## Features

- **Moves:** click, tap or drag. The board also works from the keyboard: arrow keys to move between squares, Enter to pick, Escape to cancel. Legal moves are highlighted.
- **Rules:** all standard moves, including castling, en passant and promotion to a queen, rook, bishop or knight. Moves that leave your own king in check are rejected.
- **Game endings:** checkmate, stalemate, threefold repetition, fifty-move rule, insufficient material, resignation and agreed draw.
- **Interface:** move history in standard notation, captured pieces, material lead, undo, board flip, and a layout that adapts from phone to desktop.

Threefold repetition and the fifty-move rule end the game automatically. Under official over-the-board rules a player has to claim them.

## Structure

| Path | Purpose |
| --- | --- |
| `src/engine/chess.js` | Chess rules as pure functions, independent of React |
| `src/game/gameReducer.js` | Game state: moves, undo, resignation and draws |
| `src/components/` | Board, pieces, player bars, move list and dialogs |
| `src/engine/chess.test.js` | Tests for the engine and reducer |

The move generator is checked with perft tests: it counts every legal line to a fixed depth from five positions and compares the totals with published values.
