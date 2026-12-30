import type { Drawing } from "@/entities/work";
import { twcn } from "@/utilities";

/**
 * A drawing from the vault, drawn in place. Its colours and fonts come from the semantic tokens inside the SVG,
 * so the drawing keeps the site's look; opened on its own, the same file still shows its colours.
 */
export function DrawingView({
  drawing,
  label,
  fill,
}: {
  drawing: Drawing;
  label: string;
  /** Fills the frame it is in, on the floor plan. */
  fill?: boolean;
}) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={drawing.viewBox}
      className={twcn(
        "block h-auto w-full fill-none stroke-line",
        fill && "size-full"
      )}
      dangerouslySetInnerHTML={{ __html: drawing.body }}
    />
  );
}
