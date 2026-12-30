"use client";

import { animate } from "motion/react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { forgetVisit, seenWorks } from "@/components/floor-plan/visit";
import type { Content } from "@/content/vault";
import { topicPath, type Work } from "@/entities/work";

/** The credits roll up the screen in about this many seconds, then the last screen stays. */
const ROLL_SECONDS = 15;

/**
 * The ending credits, which open on black after the iris has closed. They roll up the screen and stop on the farewell.
 * Reduced motion shows them all at once; a click, tap, scroll or Escape goes to the last screen.
 */
export function ExitPage({
  exit,
  works,
}: {
  exit: Content["exit"];
  works: readonly Work[];
}) {
  const { labels } = exit;
  // Read after the page is shown, since the visit is only known in the browser.
  const [seen, setSeen] = useState<Work[]>();
  const [rolling, setRolling] = useState(false);
  const columnRef = useRef<HTMLDivElement>(null);
  const creditsRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<HTMLElement>(null);
  const rollRef = useRef<ReturnType<typeof animate>>(undefined);

  // A layout effect, so the page is set before its first paint in the browser.
  useLayoutEffect(() => {
    const ids = seenWorks();
    setSeen(works.filter(({ id }) => ids.includes(id)));
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      setRolling(true);
  }, []);

  // The column starts below the screen and rolls until the last screen is in place.
  useLayoutEffect(() => {
    if (!rolling || !seen) return;
    const column = columnRef.current!;
    const credits = creditsRef.current!;
    column.style.transform = `translateY(${innerHeight}px)`;
    column.style.visibility = "visible";
    const roll = animate(innerHeight, -credits.offsetHeight, {
      duration: ROLL_SECONDS,
      ease: "linear",
      onUpdate: (y) => (column.style.transform = `translateY(${y}px)`),
    });
    rollRef.current = roll;
    return () => roll.stop();
  }, [rolling, seen]);

  useEffect(() => {
    /** Stops the roll on the last screen, or scrolls to it when nothing rolls. */
    const skip = () => {
      if (rollRef.current) {
        rollRef.current.stop();
        rollRef.current = undefined;
        columnRef.current!.style.transform = `translateY(${-creditsRef.current!.offsetHeight}px)`;
      } else lastRef.current?.scrollIntoView({ block: "start" });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
        return;
      skip();
    };
    // A link or button keeps its own press, so starting again still works while the credits roll.
    const onPress = (event: PointerEvent) => {
      if (rollRef.current && !(event.target as Element).closest("a, button"))
        skip();
    };
    const onScroll = () => rollRef.current && skip();
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPress);
    window.addEventListener("wheel", onScroll, { passive: true });
    window.addEventListener("touchmove", onScroll, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener("wheel", onScroll);
      window.removeEventListener("touchmove", onScroll);
    };
  }, []);

  return (
    <main
      className={
        rolling
          ? "bg-credits text-on-credits fixed inset-0 overflow-hidden"
          : "bg-credits text-on-credits min-h-dvh"
      }
    >
      <div ref={columnRef} className="credits-column">
        <div ref={creditsRef} className="px-6 pt-16 pb-24 break-keep">
          <div className="mx-auto w-full max-w-180">
            <p className="text-sm font-bold">{exit.title}</p>

            {seen && seen.length > 0 && (
              <Section title={labels.seen}>
                <ul
                  aria-label={labels.seen}
                  className="border-on-credits mt-4 border-t"
                >
                  {seen.map((work) => (
                    <li key={work.id} className="border-on-credits border-b">
                      <Link
                        href={topicPath(work)}
                        className="focus-visible:outline-accent flex min-h-12 items-center py-2 text-lg font-bold focus-visible:outline-3 focus-visible:-outline-offset-3 pointer-fine:hover:underline"
                      >
                        {work.title.ko}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <Section title={labels.shown}>
              <ul
                aria-label={labels.shown}
                className="border-on-credits mt-4 border-t"
              >
                {works.map(({ id, title }) => (
                  <li
                    key={id}
                    className="border-on-credits border-b py-2 text-lg font-bold"
                  >
                    {title.ko}
                  </li>
                ))}
              </ul>
            </Section>

            <Section title={labels.design}>
              <p className="mt-4 text-lg font-bold">{exit.designer}</p>
            </Section>

            <Section title={labels.tools}>
              <p lang="en" className="mt-4 text-lg font-bold">
                {exit.tools}
              </p>
            </Section>

            <Section title={labels.fonts}>
              <p className="mt-4 text-lg font-bold">{exit.typefaces}</p>
            </Section>
          </div>
        </div>

        <section
          ref={lastRef}
          className="flex min-h-dvh flex-col justify-center px-6 break-keep"
        >
          <div className="mx-auto w-full max-w-180">
            <h1 className="font-display text-[clamp(2.25rem,8vw,3.5rem)]/[1.2] font-black tracking-tight">
              {exit.farewell}
            </h1>

            <section className="border-on-credits mt-14 border-t pt-4">
              <h2 className="font-display text-2xl font-extrabold">
                {labels.contacts}
              </h2>
              <ul className="mt-4 space-y-2 font-bold">
                {exit.contacts.map(({ label, href }) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="focus-visible:outline-accent inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <Link
              href="/exhibition"
              onClick={(event) => {
                // Opening a new visit in another tab leaves this tab's visit as it is.
                if (
                  event.button === 0 &&
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey
                )
                  forgetVisit();
              }}
              className="border-on-credits bg-accent text-on-accent mt-14 inline-flex min-h-12 items-center border-2 px-6 text-sm font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              처음부터 다시 보기
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-on-credits mt-14 border-t pt-4">
      <h2 className="font-display text-2xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}
