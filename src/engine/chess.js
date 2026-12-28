/**
 * Chess rules engine. Pure functions over immutable positions; no React.
 *
 * Squares are indexes 0-63, reading the board from White's side:
 * 0 = a8, 7 = h8, 56 = a1, 63 = h1.
 * Pieces are two-character strings: colour + type, e.g. 'wK', 'bP'.
 */

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const PROMOTION_TYPES = ['Q', 'R', 'B', 'N'];

const DIAGONAL = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHT = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const ALL_DIRECTIONS = [...DIAGONAL, ...STRAIGHT];
const KNIGHT_JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const SLIDES = { B: DIAGONAL, R: STRAIGHT, Q: ALL_DIRECTIONS };

// Moving from, or capturing on, one of these squares removes these castling rights.
const RIGHTS_LOST = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };

const rowOf = (sq) => sq >> 3;
const colOf = (sq) => sq & 7;
const onBoard = (row, col) => row >= 0 && row < 8 && col >= 0 && col < 8;
export const opposite = (color) => (color === 'w' ? 'b' : 'w');
export const isLightSquare = (sq) => (rowOf(sq) + colOf(sq)) % 2 === 0;
export const squareName = (sq) => 'abcdefgh'[colOf(sq)] + (8 - rowOf(sq));
export const squareIndex = (name) => (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]);

export function parseFen(fen) {
  const [placement, turn, castling, ep, halfmove = '0', fullmove = '1'] = fen.trim().split(/\s+/);
  const board = [];
  for (const ch of placement.replaceAll('/', '')) {
    if (/\d/.test(ch)) {
      for (let i = 0; i < Number(ch); i++) board.push(null);
    } else {
      board.push((ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase());
    }
  }
  return {
    board,
    turn,
    castling: castling === '-' ? '' : castling,
    enPassant: ep === '-' ? null : squareIndex(ep),
    halfmove: Number(halfmove), // half-moves since the last capture or pawn move
    fullmove: Number(fullmove),
  };
}

export function isAttacked(board, sq, byColor) {
  const row = rowOf(sq);
  const col = colOf(sq);
  const at = (r, c) => (onBoard(r, c) ? board[r * 8 + c] : null);

  const pawnRow = row + (byColor === 'w' ? 1 : -1);
  if (at(pawnRow, col - 1) === byColor + 'P' || at(pawnRow, col + 1) === byColor + 'P') return true;
  if (KNIGHT_JUMPS.some(([dr, dc]) => at(row + dr, col + dc) === byColor + 'N')) return true;
  if (ALL_DIRECTIONS.some(([dr, dc]) => at(row + dr, col + dc) === byColor + 'K')) return true;

  const attackedAlong = (directions, slider) =>
    directions.some(([dr, dc]) => {
      let r = row + dr;
      let c = col + dc;
      while (onBoard(r, c)) {
        const piece = board[r * 8 + c];
        if (piece) return piece === byColor + slider || piece === byColor + 'Q';
        r += dr;
        c += dc;
      }
      return false;
    });
  return attackedAlong(DIAGONAL, 'B') || attackedAlong(STRAIGHT, 'R');
}

export function isInCheck(position, color = position.turn) {
  return isAttacked(position.board, position.board.indexOf(color + 'K'), opposite(color));
}

function pawnMoves({ board, turn, enPassant }, from, add) {
  const forward = turn === 'w' ? -1 : 1;
  const startRow = turn === 'w' ? 6 : 1;
  const row = rowOf(from) + forward;
  const col = colOf(from);

  const addPawn = (to, extra) => {
    if (row === 0 || row === 7) {
      PROMOTION_TYPES.forEach((promotion) => add(from, to, { ...extra, promotion }));
    } else {
      add(from, to, extra);
    }
  };

  const oneStep = row * 8 + col;
  if (!board[oneStep]) {
    addPawn(oneStep);
    const twoSteps = oneStep + forward * 8;
    if (rowOf(from) === startRow && !board[twoSteps]) add(from, twoSteps, { doubleStep: true });
  }
  for (const c of [col - 1, col + 1]) {
    if (!onBoard(row, c)) continue;
    const to = row * 8 + c;
    if (board[to]) {
      if (board[to][0] !== turn) addPawn(to);
    } else if (to === enPassant) {
      add(from, to, { enPassant: true, captured: opposite(turn) + 'P' });
    }
  }
}

function castlingMoves({ board, turn, castling }, from, add) {
  const enemy = opposite(turn);
  const [kingSide, queenSide] = turn === 'w' ? ['K', 'Q'] : ['k', 'q'];
  const empty = (...squares) => squares.every((sq) => !board[sq]);
  // The king may not start on, cross, or land on an attacked square.
  const safe = (...squares) => squares.every((sq) => !isAttacked(board, sq, enemy));

  if (castling.includes(kingSide) && empty(from + 1, from + 2) && safe(from, from + 1, from + 2)) {
    add(from, from + 2, { castle: 'K' });
  }
  if (
    castling.includes(queenSide) &&
    empty(from - 1, from - 2, from - 3) &&
    safe(from, from - 1, from - 2)
  ) {
    add(from, from - 2, { castle: 'Q' });
  }
}

/** Moves that obey piece movement but may leave the mover's own king in check. */
function pseudoLegalMoves(position) {
  const { board, turn } = position;
  const moves = [];
  const add = (from, to, extra) =>
    moves.push({ from, to, piece: board[from], captured: board[to], ...extra });

  board.forEach((piece, from) => {
    if (!piece || piece[0] !== turn) return;
    const type = piece[1];
    if (type === 'P') {
      pawnMoves(position, from, add);
      return;
    }
    const slides = type in SLIDES;
    const directions = SLIDES[type] ?? (type === 'N' ? KNIGHT_JUMPS : ALL_DIRECTIONS);
    for (const [dr, dc] of directions) {
      let r = rowOf(from) + dr;
      let c = colOf(from) + dc;
      while (onBoard(r, c)) {
        const to = r * 8 + c;
        if (board[to]?.[0] !== turn) add(from, to);
        if (board[to] || !slides) break;
        r += dr;
        c += dc;
      }
    }
    if (type === 'K') castlingMoves(position, from, add);
  });
  return moves;
}

/** Returns the position after `move`. The move is assumed to come from legalMoves(). */
export function applyMove(position, move) {
  const { turn } = position;
  const { from, to } = move;
  const board = position.board.slice();
  board[to] = move.promotion ? turn + move.promotion : move.piece;
  board[from] = null;
  if (move.enPassant) board[to + (turn === 'w' ? 8 : -8)] = null;
  if (move.castle) {
    const [rookFrom, rookTo] = move.castle === 'K' ? [from + 3, from + 1] : [from - 4, from - 1];
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }
  const lost = (RIGHTS_LOST[from] ?? '') + (RIGHTS_LOST[to] ?? '');
  return {
    board,
    turn: opposite(turn),
    castling: [...position.castling].filter((right) => !lost.includes(right)).join(''),
    enPassant: move.doubleStep ? (from + to) / 2 : null,
    halfmove: move.captured || move.piece[1] === 'P' ? 0 : position.halfmove + 1,
    fullmove: position.fullmove + (turn === 'b' ? 1 : 0),
  };
}

export function legalMoves(position) {
  return pseudoLegalMoves(position).filter(
    (move) => !isInCheck(applyMove(position, move), position.turn),
  );
}

/** Standard algebraic notation, e.g. "Nbd7", "exd6", "O-O", "e8=Q#". */
export function toSan(position, move, legal = legalMoves(position)) {
  const type = move.piece[1];
  let san;
  if (move.castle) {
    san = move.castle === 'K' ? 'O-O' : 'O-O-O';
  } else {
    const origin = squareName(move.from);
    let prefix = '';
    if (type === 'P') {
      if (move.captured) prefix = origin[0];
    } else {
      prefix = type;
      const rivals = legal.filter(
        (m) => m.piece === move.piece && m.to === move.to && m.from !== move.from,
      );
      if (rivals.length) {
        const sharesFile = rivals.some((m) => colOf(m.from) === colOf(move.from));
        const sharesRank = rivals.some((m) => rowOf(m.from) === rowOf(move.from));
        if (!sharesFile) prefix += origin[0];
        else if (!sharesRank) prefix += origin[1];
        else prefix += origin;
      }
    }
    san = prefix + (move.captured ? 'x' : '') + squareName(move.to);
    if (move.promotion) san += '=' + move.promotion;
  }
  const next = applyMove(position, move);
  if (isInCheck(next)) san += legalMoves(next).length ? '+' : '#';
  return san;
}

/** True when neither side could checkmate by any sequence of legal moves (K, K+N, K+same-colour Bs). */
export function isInsufficientMaterial({ board }) {
  const others = [];
  board.forEach((piece, sq) => {
    if (piece && piece[1] !== 'K') others.push({ type: piece[1], light: isLightSquare(sq) });
  });
  if (others.length === 0) return true;
  if (others.length === 1 && others[0].type === 'N') return true;
  return others.every((p) => p.type === 'B' && p.light === others[0].light);
}

/** Two positions repeat only if the same side has the same moves, including castling and en passant. */
export function positionKey(position, legal = legalMoves(position)) {
  const ep = legal.some((m) => m.enPassant) ? position.enPassant : '-';
  return [position.board.map((p) => p ?? '.').join(''), position.turn, position.castling, ep].join(' ');
}

/** How the game has ended at the last of `positions`, or null if it is still in progress. */
export function getOutcome(positions) {
  const position = positions[positions.length - 1];
  const legal = legalMoves(position);
  if (legal.length === 0) {
    return isInCheck(position)
      ? { winner: opposite(position.turn), reason: 'checkmate' }
      : { winner: null, reason: 'stalemate' };
  }
  if (isInsufficientMaterial(position)) return { winner: null, reason: 'insufficient material' };

  // Only positions since the last irreversible move can match the current one.
  const key = positionKey(position, legal);
  const recent = positions.slice(-(position.halfmove + 1));
  if (recent.length >= 9 && recent.filter((p) => positionKey(p) === key).length >= 3) {
    return { winner: null, reason: 'threefold repetition' };
  }
  if (position.halfmove >= 100) return { winner: null, reason: 'the fifty-move rule' };
  return null;
}
