import Link from "next/link";

import { workPath, type Exhibit, type Work } from "@/entities/work";

import { KeyHint } from "./key-hint";

const promptClassName =
  "flex min-h-11 cursor-pointer items-center gap-3 bg-accent px-4 text-sm font-bold whitespace-nowrap text-on-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-line";

/** Invites the visitor to open the Work nearby. It is a link, so it also opens in a new tab. */
export function WorkPrompt({
  work,
  onOpen,
}: {
  work: Work;
  onOpen: () => void;
}) {
  return (
    <Link
      href={workPath(work.id)}
      onNavigate={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className={promptClassName}
    >
      <Invitation to={work.title.ko} />
    </Link>
  );
}

/** Invites the visitor to open the card of the Exhibit nearby. */
export function ExhibitPrompt({
  exhibit,
  onOpen,
}: {
  exhibit: Exhibit;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={(event) => {
        // Safari does not focus a clicked button, and closing the card gives focus back.
        event.currentTarget.focus();
        onOpen();
      }}
      className={promptClassName}
    >
      <Invitation to={exhibit.name.ko} />
    </button>
  );
}

function Invitation({ to }: { to: string }) {
  return (
    <>
      {to} 보기
      <KeyHint>Enter</KeyHint>
    </>
  );
}
