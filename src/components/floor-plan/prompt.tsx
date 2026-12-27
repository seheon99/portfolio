import Link from "next/link";

import { workPath, type Exhibit, type Work } from "@/entities/work";

const look =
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
      className={look}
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
      onClick={onOpen}
      className={look}
    >
      <Invitation to={exhibit.name.ko} />
    </button>
  );
}

function Invitation({ to }: { to: string }) {
  return (
    <>
      {to} 보기
      <kbd
        aria-hidden
        className="hidden border border-current px-1.5 font-mono text-xs/5 font-normal pointer-fine:inline"
      >
        Enter
      </kbd>
    </>
  );
}
