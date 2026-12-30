import Link from "next/link";

import { HeroSection } from "@/components";
import { DirectList } from "@/components/direct-list";
import { FloorPlan } from "@/components/floor-plan";
import { getContent, topicsOf } from "@/content/vault";
import { floorPlanOf } from "@/entities/floor-plan";

/** The first screen and the floor plan are two full-height sections that snap into place. */
export default function Home() {
  const content = getContent();
  return (
    <main className="bg-sheet">
      <HeroSection />
      <section
        id="exhibition"
        className="relative grid h-dvh snap-start grid-rows-[minmax(0,1fr)] bg-sheet md:grid-cols-[minmax(0,1fr)_13rem]"
      >
        <FloorPlan plan={floorPlanOf(content)} topics={topicsOf(content)} />
        <DirectList works={content} />
        {/* A phone visitor cannot scroll up over the plan, so this link is the way back. */}
        <Link
          href="#first-screen"
          className="absolute top-3 left-3 z-20 flex min-h-12 items-center border-2 border-line bg-sheet px-4 text-sm font-extrabold whitespace-nowrap text-content focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-fine:hover:bg-line pointer-fine:hover:text-sheet"
        >
          첫 화면으로
        </Link>
      </section>
    </main>
  );
}
