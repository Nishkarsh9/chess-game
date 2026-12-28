import {
  START_FEN, applyMove, getOutcome, legalMoves, opposite, parseFen, toSan,
} from '../engine/chess.js';

/**
 * positions[i] is the board after i half-moves; moves[i] led from positions[i] to positions[i + 1].
 * outcome is null during play, otherwise { winner: 'w' | 'b' | null, reason }.
 */
export function createGame(fen = START_FEN) {
  const positions = [parseFen(fen)];
  return { positions, moves: [], outcome: getOutcome(positions) };
}

export const currentPosition = (game) => game.positions[game.positions.length - 1];

export function gameReducer(game, action) {
  if (action.type === 'new') return createGame();
  if (game.outcome) return game;
  const position = currentPosition(game);

  switch (action.type) {
    case 'move': {
      // Always re-validated here, so the UI can never put an illegal move on the board.
      const legal = legalMoves(position);
      const move = legal.find(
        (m) => m.from === action.from && m.to === action.to && m.promotion === action.promotion,
      );
      if (!move) return game;
      const positions = [...game.positions, applyMove(position, move)];
      return {
        positions,
        moves: [...game.moves, { ...move, san: toSan(position, move, legal) }],
        outcome: getOutcome(positions),
      };
    }
    case 'undo':
      if (!game.moves.length) return game;
      return { ...game, positions: game.positions.slice(0, -1), moves: game.moves.slice(0, -1) };
    case 'resign':
      return { ...game, outcome: { winner: opposite(position.turn), reason: 'resignation' } };
    case 'draw':
      return { ...game, outcome: { winner: null, reason: 'agreement' } };
    default:
      return game;
  }
}
