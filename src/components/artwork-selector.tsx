"use client";

import * as Headless from "@headlessui/react";

import { twcn } from "@/utilities";

import {
  heroEffectLabels,
  heroEffects,
  type HeroEffect,
} from "./hero-typography";

const pad = (n: number) => String(n).padStart(2, "0");

/** Must be rendered inside the `TabGroup` that owns the artwork `TabPanels`. */
export function ArtworkSelector({
  value,
  onChange,
  className,
}: {
  value: HeroEffect;
  onChange: (effect: HeroEffect) => void;
  className?: string;
}) {
  const index = heroEffects.indexOf(value);
  const total = heroEffects.length;
  const step = (delta: number) =>
    onChange(heroEffects[(index + delta + total) % total]);

  return (
    <nav aria-label="Artwork" className={className}>
      {/* Desktop: line tabs */}
      <div className="hidden border-2 border-line bg-sheet px-2 py-1 sm:block">
        <Headless.TabList className="flex items-center gap-1">
          {heroEffects.map((effect) => (
            <Headless.Tab
              key={effect}
              className={twcn(
                "relative px-3 py-2.5 text-sm/5 font-medium text-content-soft outline-none",
                "data-hover:text-content data-selected:text-content",
                "after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:bg-transparent after:transition-colors",
                "data-selected:after:bg-line",
                "data-focus-visible:outline-2 data-focus-visible:-outline-offset-2 data-focus-visible:outline-line"
              )}
            >
              {heroEffectLabels[effect]}
            </Headless.Tab>
          ))}
        </Headless.TabList>
      </div>

      {/* Mobile: compact single-row navigator */}
      <div className="border-2 border-line bg-sheet p-1 sm:hidden">
        <div className="flex items-center">
          <NavButton label="Previous artwork" onClick={() => step(-1)}>
            <path d="M12.5 5 7.5 10l5 5" />
          </NavButton>
          <div className="flex w-28 flex-col items-center">
            <p aria-live="polite" className="text-xs/4 text-content">
              <span className="font-semibold">{heroEffectLabels[value]}</span>{" "}
              <span className="text-content-soft tabular-nums">
                {pad(index + 1)}/{pad(total)}
              </span>
            </p>
            <div className="flex items-center">
              {heroEffects.map((effect, i) => (
                <button
                  key={effect}
                  type="button"
                  aria-label={heroEffectLabels[effect]}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => onChange(effect)}
                  className="grid h-4 w-3.5 place-items-center outline-none focus-visible:outline-2 focus-visible:outline-line"
                >
                  <span
                    className={twcn(
                      "h-1 transition-all",
                      i === index ? "w-2.5 bg-line" : "w-1 bg-line-faint"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
          <NavButton label="Next artwork" onClick={() => step(1)}>
            <path d="M7.5 5l5 5-5 5" />
          </NavButton>
        </div>
      </div>
    </nav>
  );
}

function NavButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-9 place-items-center text-content outline-none focus-visible:outline-2 focus-visible:outline-line pointer-fine:hover:bg-line pointer-fine:hover:text-sheet"
    >
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        {children}
      </svg>
    </button>
  );
}
