"use client";

import * as Headless from "@headlessui/react";
import { useEffect, useState } from "react";

import { ArtworkSelector } from "./artwork-selector";
import { HeroArt } from "./hero-art";
import {
  heroEffectLabels,
  heroEffects,
  isHeroEffect,
  selectHeroEffect,
  type HeroEffect,
} from "./hero-typography";

function readEffect() {
  return new URLSearchParams(window.location.search).get("effect");
}

export function HeroExhibit() {
  const [effect, setEffect] = useState<HeroEffect>();

  useEffect(() => {
    // The random opening pick depends on the URL and must stay client-only.
    setEffect(selectHeroEffect(readEffect()));

    function onPopState() {
      const requested = readEffect();
      if (isHeroEffect(requested)) setEffect(requested);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function select(next: HeroEffect) {
    if (next === effect) return;
    setEffect(next);
    const url = new URL(window.location.href);
    url.searchParams.set("effect", next);
    window.history.replaceState(window.history.state, "", url);
  }

  if (!effect) return null;

  return (
    <Headless.TabGroup
      selectedIndex={heroEffects.indexOf(effect)}
      onChange={(i) => select(heroEffects[i])}
      manual
    >
      <Headless.TabPanels>
        {heroEffects.map((name) => (
          // Inactive panels unmount, so only the selected artwork keeps a canvas.
          <Headless.TabPanel
            key={name}
            className="absolute inset-0 outline-none data-focus-visible:outline-2 data-focus-visible:-outline-offset-4 data-focus-visible:outline-stone-950"
          >
            <span className="sr-only">
              {heroEffectLabels[name]} typography artwork
            </span>
            <HeroArt effect={name} />
          </Headless.TabPanel>
        ))}
      </Headless.TabPanels>
      <ArtworkSelector
        value={effect}
        onChange={select}
        className="absolute top-6 left-1/2 z-10 -translate-x-1/2 sm:top-10"
      />
    </Headless.TabGroup>
  );
}
