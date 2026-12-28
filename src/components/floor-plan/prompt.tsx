import Link from "next/link";

import { topicPath, type Exhibit, type Topic } from "@/entities/work";

import { KeyHint } from "./key-hint";

const promptClassName =
  "flex min-h-11 cursor-pointer items-center gap-3 border-2 border-line bg-accent px-4 text-sm font-bold whitespace-nowrap text-on-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-line";

/** Invites the visitor to open the page of the Work or Machine Room topic nearby. It is a link, so it also opens in a new tab. */
export function PagePrompt({
  topic,
  onOpen,
}: {
  topic: Topic;
  onOpen: () => void;
}) {
  return (
    <Link
      href={topicPath(topic.id)}
      onNavigate={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className={promptClassName}
    >
      <Invitation to={topic.title.ko} />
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

/** Invites the visitor to leave at the exit. It is a link, so it also opens in a new tab. */
export function ExitPrompt({ onOpen }: { onOpen: () => void }) {
  return (
    <Link
      href="/exhibition/exit"
      onNavigate={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className={promptClassName}
    >
      나가기
      <KeyHint>Enter</KeyHint>
    </Link>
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
