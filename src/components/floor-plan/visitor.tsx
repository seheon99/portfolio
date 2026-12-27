/** The visitor seen from above, facing east. */
export function Visitor() {
  return (
    <g
      role="img"
      aria-label="관람객"
      className="fill-visitor stroke-line"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <ellipse rx="10" ry="16" />
      <circle cx="2" r="8" className="fill-sheet" />
      <path d="M6 -4l6 4-6 4" className="fill-none" />
    </g>
  );
}
