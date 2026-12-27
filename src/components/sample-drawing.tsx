/**
 * Stands in for a Work's main drawing until there is a real one: a crossed box, as architects draw an empty space.
 * It fills its parent, so the floor plan and the page show the same drawing, each in its own frame.
 */
export function SampleDrawing({ title }: { title: string }) {
  return (
    <svg
      role="img"
      aria-label={`${title} 도면 (견본)`}
      viewBox="0 0 200 110"
      className="block size-full fill-none stroke-line"
    >
      <rect width="200" height="110" className="fill-sheet stroke-none" />
      <path d="M0 0l200 110M200 0L0 110" strokeWidth="0.6" />
      <rect x="72" y="42" width="56" height="26" className="fill-sheet" />
      <text
        x="100"
        y="60"
        textAnchor="middle"
        className="fill-content stroke-none text-[15px] font-bold"
      >
        견본
      </text>
    </svg>
  );
}
