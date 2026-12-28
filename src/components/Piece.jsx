const BASE = <path d="M11 39.5h23v-3.2c0-1.4-1.2-2.3-2.6-2.3H13.6c-1.4 0-2.6.9-2.6 2.3z" />;

const SHAPES = {
  P: (
    <>
      <path d="M17 34c0-5 3.2-7.5 3.2-13h4.6c0 5.5 3.2 8 3.2 13z" />
      <path d="M16.5 21.5h12v-2.6h-12z" />
      <circle cx="22.5" cy="13.5" r="5.5" />
    </>
  ),
  R: (
    <>
      <path d="M15.5 34l1.3-15h11.4l1.3 15z" />
      <path d="M12.5 8.5h4.5v3h3.2v-3h4.6v3H28v-3h4.5v7.5L29.5 19h-14l-3-3z" />
    </>
  ),
  N: (
    <>
      <path d="M14.5 34c0-7 7-9 7.5-14.5-2 1.8-4 2-5.5 2.6-1.3.6-2 2.4-3.7 2.4-1.8 0-3.3-1.7-3.3-3.5 0-2 2.5-4.5 4-8 .7-1.7 2-3 3.7-3.7L17.5 5.5l4.5 3c7.5.5 11.5 7 11.5 14.5 0 4.5-1.5 7.5-1.5 11z" />
      <circle className="piece-detail-fill" cx="18.3" cy="13.7" r="1.3" />
    </>
  ),
  B: (
    <>
      <path d="M16.5 34c0-3 2-4.5 2.5-7.5h7c.5 3 2.5 4.5 2.5 7.5z" />
      <path d="M22.5 8.5c4.5 3 7.5 6.5 7.5 11 0 3-1.8 5.5-3.5 7h-8c-1.7-1.5-3.5-4-3.5-7 0-4.5 3-8 7.5-11z" />
      <circle cx="22.5" cy="6.8" r="2.3" />
      <path className="piece-detail" d="M22.5 14.5v8M18.8 18.2h7.4" />
    </>
  ),
  Q: (
    <>
      <path d="M13.5 34L9 15l6.8 7.5L17.3 11l5.2 10.5L27.7 11l1.5 11.5L36 15l-4.5 19z" />
      <circle cx="9" cy="13" r="2.3" />
      <circle cx="17.3" cy="9" r="2.3" />
      <circle cx="27.7" cy="9" r="2.3" />
      <circle cx="36" cy="13" r="2.3" />
      <path className="piece-detail" d="M14.5 29.5h16" />
    </>
  ),
  K: (
    <>
      <path d="M20.9 14V10.6h-3.4V7.4h3.4V4h3.2v3.4h3.4v3.2h-3.4V14z" />
      <path d="M13.5 34c-3-4-5.5-7-5.5-11 0-3.8 2.8-6 6-6 3.5 0 6.5 2 8.5 5.5C24.5 19 27.5 17 31 17c3.2 0 6 2.2 6 6 0 4-2.5 7-5.5 11z" />
      <path d="M22.5 25c-2.6-3.7-4-6-4-8 0-2.3 1.8-3.8 4-3.8s4 1.5 4 3.8c0 2-1.4 4.3-4 8z" />
      <path className="piece-detail" d="M14.5 29.5h16" />
    </>
  ),
};

export default function Piece({ piece }) {
  return (
    <svg className={`piece piece-${piece[0]}`} viewBox="0 0 45 45" aria-hidden="true">
      {SHAPES[piece[1]]}
      {BASE}
    </svg>
  );
}
