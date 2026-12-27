import type { Metadata } from "next";

import Link from "next/link";
import { notFound } from "next/navigation";

import { Arrival } from "@/components/floor-plan";
import { SampleDrawing } from "@/components/sample-drawing";
import { floorPlan } from "@/entities/floor-plan";
import { works } from "@/entities/work";

interface Props {
  params: Promise<{ work: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () => works.map(({ id }) => ({ work: id }));

async function findWork({ params }: Props) {
  const { work: id } = await params;
  return works.find((work) => work.id === id) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title, description } = await findWork(props);
  return { title: `${title.ko} | Seheon Yu Portfolio`, description };
}

export default async function WorkPage(props: Props) {
  const work = await findWork(props);

  return (
    <main className="min-h-dvh bg-sheet text-content">
      <Arrival plan={floorPlan} workId={work.id} />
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
          {work.title.ko}
          <span lang="en" className="block text-xl font-bold tracking-normal">
            {work.title.en}
          </span>
        </h1>
        {work.isSample && (
          <p className="mt-6 border border-line bg-notice px-3 py-1 text-base font-bold text-on-notice">
            견본: 이 페이지의 글과 그림은 실제 내용이 아닙니다.
          </p>
        )}
        <figure className="mt-8 border-2 border-line">
          <SampleDrawing title={work.title.ko} />
        </figure>
        {work.sections.map(({ heading, paragraphs, quotation }) => (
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
