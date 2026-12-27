import Link from "next/link";

import { topicPath, type Topic } from "@/entities/work";

/** Invites the visitor to open what is nearby. It is a link, so it also opens in a new tab. */
export function Prompt({
  topic,
  onOpen,
}: {
  topic: Topic;
  onOpen: () => void;
}) {
  return (
    <Link
      data-accent={topic.accent}
      href={topicPath(topic.id)}
      onNavigate={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className="flex min-h-11 items-center gap-3 border-2 border-line bg-accent px-4 text-sm font-bold whitespace-nowrap text-on-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-line"
    >
      {topic.title.ko} 보기
      <kbd
        aria-hidden
        className="hidden border border-current px-1.5 font-mono text-xs/5 font-normal pointer-fine:inline"
      >
        Enter
      </kbd>
    </Link>
  );
}
