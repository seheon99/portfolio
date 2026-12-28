"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { forgetVisit, seenWorks } from "@/components/floor-plan/visit";
import { topicPath, works, type Work } from "@/entities/work";

/** The farewell at the exit: the Works seen in this tab, the contacts, and starting again. */
export function ExitPage() {
  // Read after the page is shown, since the visit is only known in the browser.
  const [seen, setSeen] = useState<Work[]>();
  useEffect(() => {
    const ids = seenWorks();
    setSeen(works.filter(({ id }) => ids.includes(id)));
  }, []);

  return (
    <main className="min-h-dvh bg-sheet text-content">
      <div className="mx-auto max-w-180 px-6 pt-16 pb-24 break-keep">
        <p className="border-b border-line pb-2 text-sm font-bold text-content-soft">
          나가는 길
        </p>
        <h1 className="mt-10 font-display text-[clamp(2.25rem,8vw,3.5rem)]/[1.2] font-black tracking-tight">
          더 좋은 작품으로 찾아뵙겠습니다. 감사합니다.
        </h1>

        {seen && (
          <section className="mt-14 border-t border-line pt-4">
            <h2 className="font-display text-2xl font-extrabold">본 작품</h2>
            {seen.length > 0 ? (
              <ul aria-label="본 작품" className="mt-4 border-t border-line">
                {seen.map((work) => (
                  <li key={work.id} className="border-b border-line">
                    <Link
                      href={topicPath(work.id)}
                      className="flex min-h-12 items-center gap-3 py-2 text-lg font-bold focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-accent pointer-fine:hover:underline"
                    >
                      {work.title.ko}
                      {work.title.en !== work.title.ko && (
                        <span lang="en" className="text-sm font-normal">
                          {work.title.en}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4">아직 본 작품이 없습니다.</p>
            )}
          </section>
        )}

        <section className="mt-14 border-t border-line pt-4">
          <h2 className="font-display text-2xl font-extrabold">연락처</h2>
          <ul className="mt-4 space-y-2 font-bold">
            <li>
              <a
                href="https://github.com/seheon99"
                className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                GitHub
              </a>
            </li>
            <li>
              <a
                href="https://blog.seheon.kr"
                className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                블로그
              </a>
            </li>
            <li>
              <a
                href="mailto:seheonyu99@gmail.com"
                className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                seheonyu99@gmail.com
              </a>
            </li>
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
          className="mt-14 inline-flex min-h-12 items-center border-2 border-line bg-accent px-6 text-sm font-extrabold text-on-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-line"
        >
          처음부터 다시 보기
        </Link>
      </div>
    </main>
  );
}
