import { useMemo, useReducer, useState } from 'react';
import { PROMOTION_TYPES, isInCheck, legalMoves, opposite } from './engine/chess.js';
import { createGame, currentPosition, gameReducer } from './game/gameReducer.js';
import { PIECE_NAMES, PLAYER_NAMES, describeOutcome } from './game/labels.js';
import Board from './components/Board.jsx';
import Dialog from './components/Dialog.jsx';
import MoveList from './components/MoveList.jsx';
import Piece from './components/Piece.jsx';
import PlayerBar from './components/PlayerBar.jsx';

export default function App() {
  const [game, dispatch] = useReducer(gameReducer, undefined, () => createGame());
  const [gameId, setGameId] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [autoFlip, setAutoFlip] = useState(false);
  const [promotion, setPromotion] = useState(null); // { from, to } awaiting a piece choice
  const [confirming, setConfirming] = useState(null); // 'new' | 'resign' | 'draw'
  const [resultDismissed, setResultDismissed] = useState(false);

  const { moves, outcome } = game;
  const position = currentPosition(game);
  const { turn } = position;
  const legal = useMemo(() => legalMoves(position), [position]);
  const inCheck = isInCheck(position);
  const bottom = (autoFlip ? turn === 'b' : flipped) ? 'b' : 'w';
  const player = PLAYER_NAMES[turn];
  const result = outcome && describeOutcome(outcome);

  function handleMove(from, to) {
    if (legal.some((m) => m.from === from && m.to === to && m.promotion)) setPromotion({ from, to });
    else dispatch({ type: 'move', from, to });
  }

  function startNewGame() {
    dispatch({ type: 'new' });
    setGameId((id) => id + 1);
    setResultDismissed(false);
    setConfirming(null);
  }

  const confirmations = {
    new: {
      title: 'Start a new game?',
      text: 'The current game will be lost.',
      button: 'New game',
      action: startNewGame,
    },
    resign: {
      title: `${player}, resign this game?`,
      text: `${PLAYER_NAMES[opposite(turn)]} will win.`,
      button: 'Resign',
      action: () => dispatch({ type: 'resign' }),
    },
    draw: {
      title: 'Agree to a draw?',
      text: 'Both players must agree. The game will end with no winner.',
      button: 'Agree to draw',
      action: () => dispatch({ type: 'draw' }),
    },
  };
  const confirmation = confirmations[confirming];

  let status = `${player} to move`;
  if (result) status = `${result.title} ${result.detail}`;
  else if (inCheck) status = `${player} is in check`;

  const bar = (color) => (
    <PlayerBar color={color} position={position} moves={moves} active={!outcome && turn === color} />
  );

  return (
    <main className="app">
      <h1 className="visually-hidden">Chess</h1>
      <div className="play-area">
        {bar(opposite(bottom))}
        <Board
          key={gameId}
          position={position}
          legal={legal}
          lastMove={moves[moves.length - 1]}
          checkedKing={inCheck ? position.board.indexOf(turn + 'K') : null}
          flipped={bottom === 'b'}
          disabled={Boolean(outcome)}
          onMove={handleMove}
        />
        {bar(bottom)}
      </div>

      <aside className="panel">
        <p className={`status ${inCheck && !outcome ? 'check' : ''}`} role="status">{status}</p>
        <MoveList moves={moves} />
        <div className="controls">
          <button type="button" disabled={!moves.length || outcome} onClick={() => dispatch({ type: 'undo' })}>
            Undo move
          </button>
          <button type="button" disabled={autoFlip} onClick={() => setFlipped(!flipped)}>Flip board</button>
          <button type="button" disabled={outcome} onClick={() => setConfirming('draw')}>Draw</button>
          <button type="button" disabled={outcome} onClick={() => setConfirming('resign')}>Resign</button>
          <button
            type="button"
            className="primary"
            onClick={() => (moves.length && !outcome ? setConfirming('new') : startNewGame())}
          >
            New game
          </button>
        </div>
        <label className="toggle">
          <input type="checkbox" checked={autoFlip} onChange={(e) => setAutoFlip(e.target.checked)} />
          Turn the board to face the player to move
        </label>
      </aside>

      {promotion && (
        <Dialog title="Promote pawn to" onClose={() => setPromotion(null)}>
          <div className="promotion">
            {PROMOTION_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                aria-label={PIECE_NAMES[type]}
                title={PIECE_NAMES[type]}
                onClick={() => {
                  dispatch({ type: 'move', ...promotion, promotion: type });
                  setPromotion(null);
                }}
              >
                <Piece piece={turn + type} />
              </button>
            ))}
          </div>
        </Dialog>
      )}

      {confirmation && (
        <Dialog title={confirmation.title} onClose={() => setConfirming(null)}>
          <p>{confirmation.text}</p>
          <div className="dialog-actions">
            <button type="button" onClick={() => setConfirming(null)}>Keep playing</button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                confirmation.action();
                setConfirming(null);
              }}
            >
              {confirmation.button}
            </button>
          </div>
        </Dialog>
      )}

      {result && !resultDismissed && !confirming && (
        <Dialog title={result.title} onClose={() => setResultDismissed(true)}>
          <p>{result.detail}</p>
          <div className="dialog-actions">
            <button type="button" onClick={() => setResultDismissed(true)}>View board</button>
            <button type="button" className="primary" onClick={startNewGame}>New game</button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
