import type { Catalogue } from "@/components/direct-list";
import { DirectLinks } from "@/components/direct-list";

/** Shown when the floor plan cannot be drawn: the direct list still opens every page. */
export function PlanFailed({ works }: { works: Catalogue }) {
  return (
    <main className="min-h-dvh bg-sheet p-6 text-content">
      <h1 className="font-display text-2xl font-extrabold">
        평면도를 표시할 수 없습니다.
      </h1>
      <p className="mt-2">아래 목록에서 작품을 바로 볼 수 있습니다.</p>
      <DirectLinks
        works={works}
        className="mt-6 max-w-80 border-2 border-line"
      />
    </main>
  );
}
