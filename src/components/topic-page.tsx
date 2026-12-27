import type { Metadata } from "next";

import Link from "next/link";

import { Arrival, SeenWork } from "@/components/floor-plan";
import { SampleDrawing } from "@/components/sample-drawing";
import { floorPlan } from "@/entities/floor-plan";
import type { Topic } from "@/entities/work";

export const topicMetadata = ({ title, description }: Topic): Metadata => ({
  title: `${title.ko} | Seheon Yu Portfolio`,
  description,
});

/** The page of a Work or of the Machine Room. */
export function TopicPage({ topic }: { topic: Topic }) {
  return (
    <main className="min-h-dvh bg-sheet text-content">
      <Arrival plan={floorPlan} workId={topic.id} />
      {/* The Machine Room is not a Work, so it is not recorded as seen. */}
      {"kind" in topic && <SeenWork workId={topic.id} />}
      <nav
        aria-label="전시장"
        className="sticky top-0 z-10 border-b border-line bg-sheet"
      >
        <Link
          href="/exhibition"
          className="inline-flex min-h-12 items-center px-6 text-sm font-bold underline-offset-4 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-accent pointer-fine:hover:underline"
        >
          ← 전시장으로 돌아가기
        </Link>
      </nav>

      <article className="mx-auto max-w-180 px-6 pt-10 pb-24 text-[17px]/[1.8] break-keep">
        <h1 className="font-display text-[clamp(2.5rem,9vw,4rem)]/[1.15] font-black tracking-tight">
          {topic.title.ko}
          {topic.title.en !== topic.title.ko && (
            <span lang="en" className="block text-xl font-bold tracking-normal">
              {topic.title.en}
            </span>
          )}
        </h1>
        {topic.isSample && (
          <p className="mt-6 border border-line bg-notice px-3 py-1 text-base font-bold text-on-notice">
            견본: 이 페이지의 글과 그림은 실제 내용이 아닙니다.
          </p>
        )}
        <figure className="mt-8 border-2 border-line">
          <SampleDrawing title={topic.title.ko} />
        </figure>
        {topic.sections.map(({ heading, paragraphs, quotation }) => (
          <section key={heading} className="mt-12 border-t border-line pt-4">
            <h2 className="font-display text-2xl font-extrabold">{heading}</h2>
            {paragraphs.map((paragraph, i) => (
              <p key={i} className="mt-4">
                {paragraph}
              </p>
            ))}
            {quotation && (
              <blockquote className="mt-6 border-l-2 border-line pl-4 font-quotation text-xl/[1.7]">
                {quotation}
              </blockquote>
            )}
          </section>
        ))}
      </article>
    </main>
  );
}
