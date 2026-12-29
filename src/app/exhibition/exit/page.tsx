import type { Metadata } from "next";

import { ExitPage } from "@/components/exit-page";

export const metadata: Metadata = {
  title: "나가는 길 | Seheon Yu Portfolio",
  description:
    "전시를 마치고 나가는 길입니다. 관람한 작품을 돌아보고 연락처를 확인할 수 있습니다.",
};

export default function ExhibitionExitPage() {
  return <ExitPage />;
}
