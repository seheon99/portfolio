import Link from "next/link";

import { workPath, type Work } from "@/entities/work";

/** Invites the visitor to open the Work nearby. It is a link, so it also opens in a new tab. */
export function Prompt({ work, onOpen }: { work: Work; onOpen: () => void }) {
  return (
    <Link
      href={workPath(work.id)}
      onNavigate={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className="flex min-h-11 items-center gap-3 bg-accent px-4 text-sm font-bold whitespace-nowrap text-on-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-line"
    >
      {work.title.ko} 보기
      <kbd
        aria-hidden
        className="hidden border border-current px-1.5 font-mono text-xs/5 font-normal pointer-fine:inline"
      >
        Enter
      </kbd>
    </Link>
  );
}
