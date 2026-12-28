import type { Metadata } from "next";

import Link from "next/link";

import { drawings } from "@/components/drawings";
import { Arrival, SeenWork } from "@/components/floor-plan";
import { SampleDrawing } from "@/components/sample-drawing";
import { floorPlan } from "@/entities/floor-plan";
import type {
  Block,
  DrawingEntry,
  DrawingScale,
  Labelled,
  Topic,
} from "@/entities/work";

export const topicMetadata = ({ title, description }: Topic): Metadata => ({
  title: `${title.ko} | Seheon Yu Portfolio`,
  description,
});

/** The page of a Work or of the Machine Room. */
export function TopicPage({ topic }: { topic: Topic }) {
  return (
    <main
      data-accent={topic.accent}
      className="min-h-dvh bg-sheet text-content"
    >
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
          <>
            <p className="mt-6 border border-line bg-notice px-3 py-1 text-base font-bold text-on-notice">
              견본: 이 페이지의 글과 그림은 실제 내용이 아닙니다.
            </p>
            <figure className="mt-8 border-2 border-line">
              <SampleDrawing title={topic.title.ko} />
            </figure>
          </>
        )}
        {topic.body.map((block, i) => (
          <BlockView key={i} block={block} />
        ))}
      </article>
    </main>
  );
}

function BlockView({ block }: { block: Block }) {
  if (block.kind === "scales") {
    return (
      <>
        {block.scales.map((scale) => (
          <ScaleView key={scale.scale + scale.name} scale={scale} />
        ))}
      </>
    );
  }
  if (block.kind === "links") {
    return (
      <section className="mt-12 border-t border-line pt-4">
        <h2 className="font-display text-2xl font-extrabold">
          {block.heading}
        </h2>
        <ul className="mt-4 grid gap-1">
          {block.links.map(({ label, href }) => (
            <li key={href}>
              {label}:{" "}
              <a href={href} className="underline underline-offset-4 break-all">
                {href}
              </a>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const { heading, paragraphs, items, quotation } = block;
  return (
    <section className="mt-12 border-t border-line pt-4">
      <h2 className="font-display text-2xl font-extrabold">{heading}</h2>
      {paragraphs.map((paragraph, i) => (
        <p key={i} className="mt-4">
          {paragraph}
        </p>
      ))}
      {items && (
        <ul className="mt-4 grid list-disc gap-1 pl-6">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {quotation && (
        <blockquote className="mt-6 border-l-2 border-line pl-4 font-quotation text-xl/[1.7]">
          {quotation}
        </blockquote>
      )}
    </section>
  );
}

/** A level of detail: its heading, its English name, and its entries. */
function ScaleView({ scale }: { scale: DrawingScale }) {
  const heading = `${scale.scale} ${scale.name}${
    scale.subtitle ? ` · ${scale.subtitle}` : ""
  }`;
  // The 1:5 records are lists of what was done; the other levels are paragraphs.
  const asList = scale.scale === "1:5";
  return (
    <section className="mt-12 border-t border-line pt-4">
      <h2 className="font-display text-2xl font-extrabold">{heading}</h2>
      <p lang="en" className="text-sm text-content-soft">
        {scale.english}
      </p>
      {scale.entries.map((entry, i) => (
        <EntryView
          key={i}
          entry={entry}
          label={`${entry.heading ?? heading} 도면`}
          asList={asList}
        />
      ))}
    </section>
  );
}

function EntryView({
  entry,
  label,
  asList,
}: {
  entry: DrawingEntry;
  label: string;
  asList: boolean;
}) {
  const Drawing = drawings[entry.drawing];
  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2 md:items-start">
      <div className="border-2 border-line">
        <Drawing label={label} />
      </div>
      <div>
        {entry.heading && (
          <h3 className="font-display text-xl font-extrabold">
            {entry.heading}
          </h3>
        )}
        {asList ? (
          <ul className="mt-3 grid gap-2 pl-5">
            {entry.points.map((point) => (
              <Point key={point.label} point={point} as="li" />
            ))}
          </ul>
        ) : (
          entry.points.map((point) => (
            <Point key={point.label} point={point} as="p" className="mt-3" />
          ))
        )}
      </div>
    </div>
  );
}

function Point({
  point,
  as: Tag,
  className,
}: {
  point: Labelled;
  as: "p" | "li";
  className?: string;
}) {
  return (
    <Tag className={className}>
      <strong>{point.label}:</strong> {point.text}
    </Tag>
  );
}
