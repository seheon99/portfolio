import Link from "next/link";

import type { Content } from "@/content/vault";
import { topicPath, type Topic } from "@/entities/work";
import { twcn } from "@/utilities";

const LIST_ID = "direct-list";

/** The Works and the Machine Room, in the order of the vault. */
export type Catalogue = Pick<Content, "mainWorks" | "subWorks" | "machineRoom">;

/**
 * The direct list next to the floor plan. A wide screen always shows it; a phone opens it with a button.
 * The browser does all of this without scripts, so the list also works when the floor plan does not.
 */
export function DirectList({ works }: { works: Catalogue }) {
  return (
    <>
      <button
        type="button"
        popoverTarget={LIST_ID}
        className="absolute top-3 right-3 min-h-11 touch-none border-2 border-line bg-sheet px-4 text-sm font-extrabold text-content focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent md:hidden"
      >
        작품 목록
      </button>
      <DirectLinks
        works={works}
        id={LIST_ID}
        popover="auto"
        className={twcn(
          "inset-auto top-16 right-3 max-h-[calc(100dvh-5rem)] w-64 touch-pan-y overflow-y-auto border-2 border-line",
          "motion-safe:transition-opacity motion-safe:duration-160 motion-safe:starting:open:opacity-0",
          // If the screen turns wide while the list is open, the offsets keep it in the same place until it closes.
          "md:static md:inset-y-0 md:right-0 md:block md:h-dvh md:max-h-none md:w-52 md:border-0 md:border-l-2"
        )}
      />
    </>
  );
}

/** Links to every Work and the Machine Room. */
export function DirectLinks({
  works,
  className,
  ...props
}: Omit<React.ComponentProps<"nav">, "children"> & { works: Catalogue }) {
  return (
    <nav
      aria-label="작품 목록"
      className={twcn("bg-sheet text-content", className)}
      {...props}
    >
      <h2 className="px-4 pt-3 pb-1 text-xs/5 text-content-soft">작품 목록</h2>
      <Links topics={works.mainWorks} />
      <Links topics={works.subWorks} />
      <Links topics={[works.machineRoom]} />
      <ul className={listClassName}>
        <li>
          <Link href="/exhibition/exit" className={linkClassName}>
            출구
          </Link>
        </li>
      </ul>
    </nav>
  );
}

const listClassName = "border-b border-line py-1";
const linkClassName =
  "flex min-h-11 items-center gap-3 px-4 text-sm font-bold transition-colors duration-100 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-accent pointer-fine:min-h-9 pointer-fine:hover:bg-line pointer-fine:hover:text-sheet";

function Links({ topics }: { topics: readonly Topic[] }) {
  return (
    <ul className={listClassName}>
      {topics.map((topic) => (
        <li key={topic.id}>
          <Link href={topicPath(topic)} className={linkClassName}>
            <span
              aria-hidden
              data-accent={topic.accent}
              className={twcn(
                "size-3 border border-line",
                topic.accent && "bg-accent"
              )}
            />
            {topic.title.ko}
          </Link>
        </li>
      ))}
    </ul>
  );
}
