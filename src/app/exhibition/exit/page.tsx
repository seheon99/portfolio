import type { Metadata } from "next";

import { ExitPage } from "@/components/exit-page";
import { getContent, worksOf } from "@/content/vault";

const content = getContent();

export const metadata: Metadata = {
  title: `${content.exit.title} | ${content.site.title}`,
  description: content.exit.description,
};

export default function ExhibitionExitPage() {
  return <ExitPage exit={content.exit} works={worksOf(content)} />;
}
