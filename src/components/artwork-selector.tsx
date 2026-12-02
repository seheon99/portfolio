"use client";

import * as Headless from "@headlessui/react";

import { twcn } from "@/utilities";

import {
  heroEffectLabels,
  heroEffects,
  type HeroEffect,
} from "./hero-typography";
import { LiquidGlass } from "./liquid-glass";

const pad = (n: number) => String(n).padStart(2, "0");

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
      <LiquidGlass className="hidden rounded-full px-3 py-1 sm:block">
        <Headless.TabGroup
          selectedIndex={index}
          onChange={(i) => onChange(heroEffects[i])}
          manual
        >
          <Headless.TabList className="pointer-events-auto flex items-center gap-1">
            {heroEffects.map((effect) => (
              <Headless.Tab
                key={effect}
                className={twcn(
                  "relative px-3 py-2.5 text-sm/5 font-medium text-stone-600 outline-none",
                  "data-hover:text-stone-950 data-selected:text-stone-950",
                  "after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-transparent after:transition-colors",
                  "data-selected:after:bg-stone-950",
                  "data-focus-visible:rounded-full data-focus-visible:outline-2 data-focus-visible:-outline-offset-2 data-focus-visible:outline-stone-950"
                )}
              >
                {heroEffectLabels[effect]}
              </Headless.Tab>
            ))}
          </Headless.TabList>
        </Headless.TabGroup>
      </LiquidGlass>

      {/* Mobile: compact navigator */}
      <LiquidGlass className="flex w-[min(20rem,calc(100vw-3rem))] flex-col items-center gap-1 rounded-full px-2 py-1.5 sm:hidden">
        <div className="pointer-events-auto flex w-full items-center justify-between">
          <NavButton label="Previous artwork" onClick={() => step(-1)}>
            <path d="M12.5 5 7.5 10l5 5" />
          </NavButton>
          <p className="text-center" aria-live="polite">
            <span className="block text-sm/5 font-semibold text-stone-950">
              {heroEffectLabels[value]}
            </span>
            <span className="block text-xs/4 text-stone-700 tabular-nums">
              {pad(index + 1)} / {pad(total)}
            </span>
          </p>
          <NavButton label="Next artwork" onClick={() => step(1)}>
            <path d="M7.5 5l5 5-5 5" />
          </NavButton>
        </div>
        <div className="pointer-events-auto flex items-center">
          {heroEffects.map((effect, i) => (
            <button
              key={effect}
              type="button"
              aria-label={heroEffectLabels[effect]}
              aria-current={i === index ? "true" : undefined}
              onClick={() => onChange(effect)}
              className="group grid size-6 place-items-center outline-none focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-stone-950"
            >
              <span
                className={twcn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-4 bg-stone-950" : "w-1.5 bg-stone-500/60"
                )}
              />
            </button>
          ))}
        </div>
      </LiquidGlass>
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
      className="grid size-11 place-items-center rounded-full text-stone-800 outline-none hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-stone-950"
    >
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5"
      >
        {children}
      </svg>
    </button>
  );
}
