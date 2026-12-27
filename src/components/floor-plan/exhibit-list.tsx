import type { Exhibit, Topic } from "@/entities/work";

/** Opens every card without walking. It shows only while it has keyboard focus. */
export function ExhibitList({
  topics,
  onOpen,
}: {
  topics: readonly Topic[];
  onOpen: (id: Exhibit["id"]) => void;
}) {
  return (
    <ul
      aria-label="전시물"
      className="sr-only row-start-1 row-end-2 border-2 border-line bg-sheet text-content focus-within:not-sr-only focus-within:absolute focus-within:top-2 focus-within:left-2 focus-within:max-h-[calc(100%-1rem)] focus-within:overflow-y-auto sm:focus-within:top-6 sm:focus-within:left-6"
    >
      {topics.map((topic) =>
        topic.exhibits.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={(event) => {
                // Safari does not focus a clicked button, and closing the card gives focus back.
                event.currentTarget.focus();
                onOpen(id);
              }}
              className="flex min-h-11 w-full cursor-pointer items-center px-4 text-sm font-bold whitespace-nowrap focus-visible:bg-accent focus-visible:text-on-accent focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-on-accent"
            >
              {topic.title.ko} {name.ko}
            </button>
          </li>
        ))
      )}
    </ul>
  );
}
