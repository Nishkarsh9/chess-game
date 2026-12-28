import { useEffect, useRef, useState } from 'react';
import { isLightSquare, squareName } from '../engine/chess.js';
import { PIECE_NAMES, PLAYER_NAMES } from '../game/labels.js';
import Piece from './Piece.jsx';

const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

export default function Board({ position, legal, lastMove, checkedKing, flipped, disabled, onMove }) {
  const [selected, setSelected] = useState(null);
  const [focused, setFocused] = useState(60);
  const [dropTarget, setDropTarget] = useState(null);
  const squareRefs = useRef([]);
  const { board, turn } = position;

  // A move or an undo makes any selection stale.
  useEffect(() => setSelected(null), [position]);

  const targets = new Set(legal.filter((m) => m.from === selected).map((m) => m.to));
  const isOwn = (sq) => board[sq]?.[0] === turn;
  const squares = [...Array(64).keys()];
  if (flipped) squares.reverse();

  function tryMove(to) {
    if (selected !== null && targets.has(to)) onMove(selected, to);
    setSelected(null);
  }

  function handleClick(sq) {
    if (disabled) return;
    setFocused(sq);
    if (isOwn(sq)) setSelected(sq === selected ? null : sq);
    else tryMove(sq);
  }

  function handleKeyDown(event, sq) {
    if (event.key === 'Escape') setSelected(null);
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const direction = flipped ? -1 : 1;
    const row = (sq >> 3) + step[0] * direction;
    const col = (sq & 7) + step[1] * direction;
    if (row < 0 || row > 7 || col < 0 || col > 7) return;
    const next = row * 8 + col;
    setFocused(next);
    squareRefs.current[next].focus();
  }

  return (
    <div className="board" role="group" aria-label="Chess board. Use arrow keys to move between squares.">
      {squares.map((sq, i) => {
        const piece = board[sq];
        const name = squareName(sq);
        const canMoveHere = targets.has(sq);
        const classes = [
          'square',
          isLightSquare(sq) ? 'light' : 'dark',
          lastMove && (sq === lastMove.from || sq === lastMove.to) && 'last-move',
          sq === selected && 'selected',
          sq === checkedKing && 'in-check',
          canMoveHere && (legal.some((m) => m.from === selected && m.to === sq && m.captured)
            ? 'can-capture'
            : 'can-move'),
          canMoveHere && sq === dropTarget && 'drop-target',
          !disabled && (isOwn(sq) || canMoveHere) && 'interactive',
        ];
        let label = name;
        if (piece) label += `, ${PLAYER_NAMES[piece[0]]} ${PIECE_NAMES[piece[1]]}`;
        if (sq === checkedKing) label += ', in check';
        if (canMoveHere) label += ', legal move';

        return (
          <button
            key={sq}
            type="button"
            ref={(el) => { squareRefs.current[sq] = el; }}
            className={classes.filter(Boolean).join(' ')}
            data-square={name}
            aria-label={label}
            aria-pressed={sq === selected}
            tabIndex={sq === focused ? 0 : -1}
            draggable={!disabled && isOwn(sq)}
            onClick={() => handleClick(sq)}
            onKeyDown={(e) => handleKeyDown(e, sq)}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', name);
              const svg = e.currentTarget.querySelector('svg');
              const { width, height } = svg.getBoundingClientRect();
              e.dataTransfer.setDragImage(svg, width / 2, height / 2);
              setSelected(sq);
            }}
            onDragOver={(e) => {
              if (canMoveHere) e.preventDefault();
              setDropTarget(sq);
            }}
            onDrop={(e) => {
              e.preventDefault();
              tryMove(sq);
            }}
            onDragEnd={() => {
              setSelected(null);
              setDropTarget(null);
            }}
          >
            {i % 8 === 0 && <span className="coord rank">{name[1]}</span>}
            {i >= 56 && <span className="coord file">{name[0]}</span>}
            {piece && <Piece piece={piece} />}
          </button>
        );
      })}
    </div>
  );
}
