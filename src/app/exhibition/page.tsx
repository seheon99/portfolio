import type { Metadata } from "next";

import { FloorPlan } from "@/components/floor-plan";
import { floorPlan } from "@/entities/floor-plan";
import { works } from "@/entities/work";

export const metadata: Metadata = {
  title: "전시장 평면도 | Seheon Yu Portfolio",
  description: "평면도 위를 걸으며 유세헌의 작품을 만나는 전시장입니다.",
};

export default function ExhibitionPage() {
  return (
    <main>
      <FloorPlan plan={floorPlan} works={works} />
    </main>
  );
}
