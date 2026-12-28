import { describe, expect, it } from 'vitest';
import {
  START_FEN, applyMove, isInsufficientMaterial, legalMoves, parseFen, squareIndex, squareName,
} from './chess.js';
import { createGame, currentPosition, gameReducer } from '../game/gameReducer.js';

function perft(position, depth) {
  const moves = legalMoves(position);
  if (depth === 1) return moves.length;
  return moves.reduce((sum, move) => sum + perft(applyMove(position, move), depth - 1), 0);
}

/** Plays moves such as "e2e4" or "a7a8Q", failing if any is rejected. */
function play(text, fen) {
  return text.split(' ').filter(Boolean).reduce((game, m) => {
    const next = gameReducer(game, {
      type: 'move',
      from: squareIndex(m.slice(0, 2)),
      to: squareIndex(m.slice(2, 4)),
      promotion: m[4],
    });
    if (next === game) throw new Error(`Move rejected: ${m}`);
    return next;
  }, createGame(fen));
}
const lastSan = (game) => game.moves.at(-1).san;
const targets = (fen, from) =>
  legalMoves(parseFen(fen)).filter((m) => squareName(m.from) === from).map((m) => squareName(m.to));

// Published node counts: every legal line to a given depth must be generated, and no others.
describe('move generation (perft)', () => {
  it.each([
    ['starting position', START_FEN, 4, 197281],
    ['castling, pins, en passant', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
    ['en passant discovered checks', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
    ['promotions while in check', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['mixed tactics', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ])('%s', (_name, fen, depth, nodes) => {
    expect(perft(parseFen(fen), depth)).toBe(nodes);
  }, 60000);
});

describe('special moves', () => {
  it('castles on both sides and moves the rook', () => {
    const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    const game = play('e1g1 e8c8', fen);
    const { board, castling } = currentPosition(game);
    expect(game.moves.map((m) => m.san)).toEqual(['O-O', 'O-O-O']);
    expect(board[squareIndex('f1')]).toBe('wR');
    expect(board[squareIndex('d8')]).toBe('bR');
    expect(castling).toBe('');
  });
  it('forbids castling through check but allows b1 to be attacked', () => {
    expect(targets('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1')).not.toContain('g1');
    expect(targets('1r2k3/8/8/8/8/8/8/R3K3 w Q - 0 1', 'e1')).toContain('c1');
  });
  it('captures en passant only on the very next move', () => {
    const game = play('e2e4 a7a6 e4e5 d7d5 e5d6');
    expect(lastSan(game)).toBe('exd6');
    expect(currentPosition(game).board[squareIndex('d5')]).toBeNull();
    expect(() => play('e2e4 a7a6 e4e5 d7d5 h2h3 h7h6 e5d6')).toThrow('e5d6');
  });
  it('promotes to the chosen piece, and requires a choice', () => {
    const fen = '7k/P7/8/8/8/8/8/K7 w - - 0 1';
    expect(lastSan(play('a7a8Q', fen))).toBe('a8=Q+');
    expect(lastSan(play('a7a8N', fen))).toBe('a8=N');
    expect(() => play('a7a8', fen)).toThrow();
  });
});

describe('turns and validation', () => {
  it('rejects moving out of turn, illegal moves, and exposing the king', () => {
    expect(() => play('e7e5')).toThrow();
    expect(() => play('e2e5')).toThrow();
    expect(() => play('e2e3', '4k3/4r3/8/8/8/8/4R3/4K3 w - - 0 1')).not.toThrow();
    expect(() => play('e2d2', '4k3/4r3/8/8/8/8/4R3/4K3 w - - 0 1')).toThrow();
  });
  it('disambiguates notation', () => {
    expect(lastSan(play('b1d2', '4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1'))).toBe('Nbd2');
    expect(lastSan(play('a1a3', '4k3/8/8/R7/8/8/8/R3K3 w - - 0 1'))).toBe('R1a3');
  });
  it('undoes one half-move', () => {
    const game = gameReducer(play('e2e4 e7e5'), { type: 'undo' });
    expect(game).toEqual(play('e2e4'));
  });
});

describe('game endings', () => {
  it('checkmate, after which no move is accepted', () => {
    const game = play('f2f3 e7e5 g2g4 d8h4');
    expect(lastSan(game)).toBe('Qh4#');
    expect(game.outcome).toEqual({ winner: 'b', reason: 'checkmate' });
    expect(gameReducer(game, { type: 'move', from: 48, to: 40 })).toBe(game);
  });
  it('stalemate', () => {
    expect(play('b5b6', 'k7/8/2K5/1Q6/8/8/8/8 w - - 0 1').outcome).toEqual({ winner: null, reason: 'stalemate' });
  });
  it('threefold repetition, not twofold', () => {
    const shuffle = 'g1f3 g8f6 f3g1 f6g8';
    expect(play(shuffle).outcome).toBeNull();
    expect(play(`${shuffle} ${shuffle}`).outcome.reason).toBe('threefold repetition');
  });
  it('fifty-move rule, with checkmate taking priority', () => {
    expect(play('a1a2', '7k/8/8/8/8/8/8/R3K3 w - - 98 80').outcome).toBeNull();
    expect(play('a1a2', '7k/8/8/8/8/8/8/R3K3 w - - 99 80').outcome.reason).toBe('the fifty-move rule');
    expect(play('a1a8', '7k/8/6K1/8/8/8/8/R7 w - - 99 80').outcome.reason).toBe('checkmate');
  });
  it('insufficient material', () => {
    const insufficient = (placement) => isInsufficientMaterial(parseFen(`${placement} w - - 0 1`));
    expect(insufficient('4k3/8/8/8/8/8/8/4K3')).toBe(true);
    expect(insufficient('4k3/8/8/8/8/8/8/4KN2')).toBe(true);
    expect(insufficient('2b1k3/8/8/8/8/8/8/4KB2')).toBe(true); // both on light squares
    expect(insufficient('4kb2/8/8/8/8/8/8/4KB2')).toBe(false); // opposite colours
    expect(insufficient('4k3/8/8/8/8/8/8/3NKN2')).toBe(false);
    expect(insufficient('4k3/8/8/8/8/8/P7/4K3')).toBe(false);
  });
  it('resignation and agreed draw', () => {
    expect(gameReducer(play('e2e4'), { type: 'resign' }).outcome).toEqual({ winner: 'w', reason: 'resignation' });
    expect(gameReducer(play('e2e4'), { type: 'draw' }).outcome).toEqual({ winner: null, reason: 'agreement' });
  });
});
