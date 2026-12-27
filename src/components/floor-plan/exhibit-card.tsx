import { useId, useLayoutEffect, useRef } from "react";

import type { Exhibit } from "@/entities/work";
import { twcn } from "@/utilities";

import { SampleDrawing } from "../sample-drawing";

/** The half of the view a card covers: beside the visitor on a wide screen, above or below them on a phone. */
export interface CardSide {
  x: "left" | "right";
  y: "top" | "bottom";
}

/** An Exhibit read in place. The floor plan stays usable, so the visitor can also just walk away. */
export function ExhibitCard({
  exhibit,
  workTitle,
  side,
  onClose,
}: {
  exhibit: Exhibit;
  workTitle: string;
  /** Where the open card goes. Without it, the card is closed. */
  side: CardSide | undefined;
  onClose: () => void;
}) {
  const headingId = useId();
  const cardRef = useRef<HTMLDialogElement>(null);
  const isOpen = side !== undefined;

  useLayoutEffect(() => {
    const card = cardRef.current!;
    // Closing gives focus back to where it was before opening.
    if (!isOpen) return card.close();
    card.show();
    // Not the close button, which an Enter key still held down would press.
    card.focus();
  }, [isOpen]);

  const { name, isSample, figure, paragraphs, facts } = exhibit;
  return (
    <dialog
      ref={cardRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      className={twcn(
        "absolute inset-x-2 inset-y-auto row-start-1 row-end-2 m-0 max-h-1/2 w-auto max-w-none overflow-y-auto overscroll-contain border-2 border-line bg-sheet text-content",
        side?.y === "bottom" ? "bottom-2" : "top-2",
        "sm:inset-x-auto sm:top-6 sm:bottom-auto sm:max-h-[calc(100%-3rem)] sm:w-[min(24rem,calc(50%-3rem))]",
        side?.x === "right" ? "sm:right-6" : "sm:left-6",
        "transition-[opacity,translate] duration-180 ease-out focus:outline-none focus-visible:outline-3 focus-visible:-outline-offset-5 focus-visible:outline-accent motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
      )}
    >
      <header className="sticky top-0 flex items-start justify-between gap-4 border-b border-line bg-sheet pl-4">
        <div className="py-2">
          <p className="text-xs/5 text-content-soft">{workTitle}</p>
          <h2 id={headingId} className="text-xl/7 font-extrabold">
            {name.ko}{" "}
            <span lang="en" className="text-sm font-bold">
              {name.en}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-4 text-sm font-bold underline-offset-4 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-accent pointer-fine:hover:underline"
        >
          닫기
          <kbd
            aria-hidden
            className="hidden border border-current px-1.5 font-mono text-xs/5 font-normal pointer-fine:inline"
          >
            Esc
          </kbd>
        </button>
      </header>

      <div className="grid gap-4 p-4 text-base/7 break-keep">
        {isSample && (
          <p className="border border-line bg-notice px-3 py-1 text-sm font-bold text-on-notice">
            견본: 이 카드의 내용은 실제 내용이 아닙니다.
          </p>
        )}
        {figure && (
          <figure>
            <div className="border border-line">
              <SampleDrawing title={name.ko} />
            </div>
            <figcaption className="mt-1 text-sm text-content-soft">
              {figure}
            </figcaption>
          </figure>
        )}
        {paragraphs?.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
        {facts && (
          <dl className="border-t border-line">
            {facts.map(({ label, value }) => (
              <div
                key={label}
                className="grid grid-cols-[5rem_1fr] border-b border-line py-1.5"
              >
                <dt className="text-sm/7 text-content-soft">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </dialog>
  );
}
