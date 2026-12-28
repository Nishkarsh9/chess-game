import { opposite } from '../engine/chess.js';
import { PIECE_NAMES, PIECE_VALUES, PLAYER_NAMES } from '../game/labels.js';
import Piece from './Piece.jsx';

const material = (board, color) =>
  board.reduce((sum, p) => sum + (p?.[0] === color ? PIECE_VALUES[p[1]] : 0), 0);

export default function PlayerBar({ color, position, moves, active }) {
  const captured = moves
    .filter((m) => m.captured?.[0] === opposite(color))
    .map((m) => m.captured)
    .sort((a, b) => PIECE_VALUES[b[1]] - PIECE_VALUES[a[1]]);
  const lead = material(position.board, color) - material(position.board, opposite(color));

  return (
    <div className={`player-bar ${active ? 'active' : ''}`}>
      <span className={`player-dot ${color}`} aria-hidden="true" />
      <strong>{PLAYER_NAMES[color]}</strong>
      <span
        className="captured"
        role="img"
        aria-label={`Captured: ${captured.map((p) => PIECE_NAMES[p[1]]).join(', ') || 'nothing'}`}
      >
        {captured.map((piece, i) => <Piece key={i} piece={piece} />)}
      </span>
      {lead > 0 && <span className="lead" title="Material advantage">+{lead}</span>}
      {active && <span className="turn-tag">To move</span>}
    </div>
  );
}
