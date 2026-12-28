import { useEffect, useRef } from 'react';

export default function MoveList({ moves }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.scrollTop = ref.current.scrollHeight;
  }, [moves.length]);

  const rows = [];
  for (let i = 0; i < moves.length; i += 2) rows.push(moves.slice(i, i + 2));

  return (
    <div className="move-list" ref={ref} tabIndex={0} role="region" aria-label="Move history">
      {rows.length === 0 && <p className="empty">Moves will appear here.</p>}
      <ol>
        {rows.map((row, i) => (
          <li key={i}>
            <span className="move-number">{i + 1}.</span>
            {row.map((move, j) => (
              <span key={j} className={i * 2 + j === moves.length - 1 ? 'move latest' : 'move'}>
                {move.san}
              </span>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}
