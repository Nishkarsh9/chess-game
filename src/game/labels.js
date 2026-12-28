export const PLAYER_NAMES = { w: 'White', b: 'Black' };
export const PIECE_NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
export const PIECE_VALUES = { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1 };

export function describeOutcome({ winner, reason }) {
  return {
    title: winner ? `${PLAYER_NAMES[winner]} wins` : 'Draw',
    detail: `by ${reason}`,
  };
}
