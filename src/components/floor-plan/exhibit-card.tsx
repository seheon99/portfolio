import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";

import type { Exhibit } from "@/entities/work";
import { twcn } from "@/utilities";

import { KeyHint } from "./key-hint";

/** The half of the view a card covers: beside the visitor on a wide screen, above or below them on a phone. */
export interface CardSide {
  x: "left" | "right";
  y: "top" | "bottom";
  /** The height in px the card may take on a phone, between the visitor and the edge of the plan. */
  room: number;
}

/** An Exhibit read in place. The floor plan stays usable, so the visitor can also just walk away. */
export function ExhibitCard({
  exhibit,
  topicTitle,
  side,
  walking,
  onClose,
}: {
  exhibit: Exhibit;
  topicTitle: string;
  /** Where the open card goes. Without it, the card is closed. */
  side: CardSide | undefined;
  /** Opened by walking next to the Exhibit: it does not take focus, and is announced politely. */
  walking: boolean;
  onClose: () => void;
}) {
  const headingId = useId();
  const cardRef = useRef<HTMLDialogElement>(null);
  const isOpen = side !== undefined;

  useLayoutEffect(() => {
    const card = cardRef.current!;
    // Closing gives focus back to where it was before opening.
    if (!isOpen) return card.close();
    // show() moves focus to the first control, the close button, so a walk-opened card is opened without it.
    if (walking) card.open = true;
    else {
      card.show();
      // Not the close button, which an Enter key still held down would press.
      card.focus();
    }
  }, [isOpen, walking]);

  const { title, isSample, paragraphs, points } = exhibit;
  return (
    <dialog
      ref={cardRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      aria-live={walking ? "polite" : undefined}
      style={{ "--room": `${side?.room ?? 0}px` } as CSSProperties}
      className={twcn(
        "absolute inset-x-2 inset-y-auto row-start-1 row-end-2 m-0 w-auto max-w-none touch-pan-y overflow-y-auto overscroll-contain border-2 border-line bg-sheet text-content",
        // At the top it leaves room for the button of the direct list, which narrow screens show.
        side?.y === "bottom" ? "bottom-2" : "top-16",
        "max-h-(--room)",
        "sm:inset-x-auto sm:top-16 sm:bottom-auto sm:max-h-[calc(100%-5.5rem)] md:top-6 md:max-h-[calc(100%-3rem)] sm:w-[min(24rem,calc(50%-3rem))]",
        side?.x === "right" ? "sm:right-6" : "sm:left-6",
        "transition-[opacity,translate] duration-180 ease-out focus:outline-none focus-visible:outline-3 focus-visible:-outline-offset-5 focus-visible:outline-accent motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
      )}
    >
      <header className="sticky top-0 flex items-start justify-between gap-4 border-b border-line bg-sheet pl-4">
        <div className="py-2">
          <p className="text-xs/5 text-content-soft">{topicTitle}</p>
          <h2
            id={headingId}
            className="font-display text-xl/7 font-extrabold break-keep"
          >
            {title.ko}
            <span lang="en" className="block text-sm font-bold">
              {title.en}
            </span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-4 text-sm font-bold underline-offset-4 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-accent pointer-fine:hover:underline"
        >
          닫기
          <KeyHint>Esc</KeyHint>
        </button>
      </header>

      <div className="grid gap-4 p-4 text-base/7 break-keep">
        {isSample && (
          <p className="border border-line bg-notice px-3 py-1 text-sm font-bold text-on-notice">
            견본: 이 카드의 내용은 실제 내용이 아닙니다.
          </p>
        )}
        {paragraphs?.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
        {points?.map(({ label, text }) => (
          <p key={label}>
            <strong>{label}:</strong> {text}
          </p>
        ))}
      </div>
    </dialog>
  );
}
