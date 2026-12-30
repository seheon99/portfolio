import type { Metadata } from "next";

import { DirectList } from "@/components/direct-list";
import { FloorPlan } from "@/components/floor-plan";
import { PlanBoundary } from "@/components/plan-boundary";
import { PlanFailed } from "@/components/plan-failed";
import { getContent, topicsOf } from "@/content/vault";
import { floorPlanOf } from "@/entities/floor-plan";

const content = getContent();

export const metadata: Metadata = {
  title: `${content.floorPlan.title} | ${content.site.title}`,
  description: content.floorPlan.description,
};

export default function ExhibitionPage() {
  return (
    <PlanBoundary fallback={<PlanFailed works={content} />}>
      <main className="relative grid h-dvh grid-rows-[minmax(0,1fr)] bg-sheet md:grid-cols-[minmax(0,1fr)_13rem]">
        <FloorPlan plan={floorPlanOf(content)} topics={topicsOf(content)} />
        <DirectList works={content} />
      </main>
    </PlanBoundary>
  );
}
