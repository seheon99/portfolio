import Link from "next/link";

import { twcn } from "@/utilities";

export function ExhibitionEntrance({
  href = "/exhibition",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={twcn(
        "flex min-h-12 items-center gap-3 border-2 border-line bg-sheet px-4 text-sm font-extrabold whitespace-nowrap text-content",
        "transition-colors duration-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-fine:hover:bg-line pointer-fine:hover:text-sheet",
        className
      )}
    >
      {/* A door as drawn on a floor plan: the leaf and its swing. */}
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="size-5"
      >
        <path d="M0 17h3M17 17h3" strokeWidth="4" />
        <path d="M3 17V3a14 14 0 0 1 14 14" />
      </svg>
      전시장 입장
    </Link>
  );
}
